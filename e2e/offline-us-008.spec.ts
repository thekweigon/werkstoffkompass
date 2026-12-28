import type { Page } from '@playwright/test';
import { expectNoA11yViolations } from './support/a11y';
import { expect, test, type AppServer } from './support/app-server';
import {
  LANGS,
  checkResult,
  comeOnline,
  coveredControls,
  dateLine,
  expectedCatalogLine,
  installClockSkew,
  markSession,
  norm,
  offlineHint,
  readText,
  resultCount,
  resume,
  selectLanguage,
  sessionState,
  startAnnouncementLog,
  statusAnnouncements,
  texts,
  textOf,
  type Lang,
} from './support/status';
import { expectTouchTargets } from './support/touch-targets';
import { forceWideFont, horizontalOverflow } from './support/wide-font';

// Task US-008/T3: acceptance tests for taking over a new catalog state and a new app version.
// The network, the catalog and the service worker version are controlled by the test server
// (e2e/support/app-server.ts), never by the browser (guard G15). Expectations derive from data and locale files.
// "In the foreground again" is simulated with a visibilitychange event and a skipped throttle minute (ADR-0009).
test.use({ serviceWorkers: 'allow', locale: 'de-DE' });

// Central time limits (requirements, not waits).
/** NFR-10 / US-008/AK-5: the manual check ends within 10 s. */
const CHECK_BUDGET_MS = 10000;
/** Test-only: how long a background check or an update check may take until the page shows its result. */
const SETTLE_MS = 8000;
/** US-008/AK-7: "5 s waiting" - the app must not reload by itself in that time. */
const NO_AUTO_RELOAD_MS = 5000;

type Material = {
  id: string;
  number: string;
  name: string;
  group: string;
  designations?: { system: string; value: string }[];
  composition: { element: string }[];
};
type Catalog = { catalogVersion: string; materials: Material[]; [key: string]: unknown };
const deliveredText = readText('public/data/catalog.json');
const delivered = JSON.parse(deliveredText) as Catalog;
const all = delivered.materials;
const total = all.length;
const catalogPath = '/data/catalog.json';
const emptyText = readText('src/test/fixtures/empty.catalog.json');
const invalidText = readText('src/test/fixtures/invalid-rule-min-le-max.json');

const bumpDay = (iso: string): string =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const newVersion = bumpDay(delivered.catalogVersion);
const derive = (keep: (m: Material) => boolean): { text: string; materials: Material[] } => {
  const materials = all.filter(keep);
  return {
    text: JSON.stringify({ ...delivered, catalogVersion: newVersion, materials }, null, 2),
    materials,
  };
};
const hasElement = (m: Material, e: string) => m.composition.some((c) => c.element === e);

/** A material with Mn that the new state no longer has (also used for the open detail view, AK-4). */
const victim = [...all].reverse().find((m) => hasElement(m, 'Mn'))!;
const withoutVictim = derive((m) => m.id !== victim.id);

const hrefOf = (m: Pick<Material, 'id'>) => `#/material/${encodeURIComponent(m.id)}`;
const listLinks = (page: Page) => page.locator('main a[href^="#/material/"]');
const hrefs = (page: Page) =>
  listLinks(page).evaluateAll((els) => els.map((e) => e.getAttribute('href')!));
const searchBox = (page: Page, lang: Lang = 'de') =>
  page.getByLabel(texts(lang).search.term.label as unknown as string, { exact: true });
const elementSelect = (page: Page, lang: Lang = 'de') =>
  page.getByLabel((texts(lang).search.element as unknown as { label: string }).label, {
    exact: true,
  });
const heading = (page: Page) => page.getByRole('heading', { level: 1 });
/** Announcements as the log sees them (whitespace collapsed); without the hit counter, which follows the list. */
const spokenTexts = async (page: Page) =>
  (await statusAnnouncements(page)).map((a) => ({ ...a, text: norm(a.text) }));
const notice = (page: Page, text: string) => page.getByRole('status').filter({ hasText: text });
const button = (page: Page, name: string) => page.getByRole('button', { name });

// Independent re-statement of the search rule (US-002): ignore case, whitespace, dots and hyphens;
// a material-number spelling (digits, dots, spaces, at least one dot) is a prefix match on the
// material number only (US-002/AK-12).
const squash = (s: string) => s.toLowerCase().replace(/[\s.-]/g, '');
const isNumberSpelling = (term: string) => /^\d[\d. ]*$/.test(term.trim()) && term.includes('.');
const matchesTerm = (m: Material, term: string) =>
  isNumberSpelling(term)
    ? squash(m.number).startsWith(squash(term))
    : [m.number, m.name, ...(m.designations ?? []).map((d) => d.value)].some((c) =>
        squash(c).includes(squash(term)),
      );

type Stored = { text: string; savedAt: string } | null;
const readStored = (page: Page): Promise<Stored> =>
  page.evaluate(
    () =>
      new Promise<Stored>((resolveStored, reject) => {
        const open = indexedDB.open('werkstoffkompass', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('catalog');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const get = db.transaction('catalog', 'readonly').objectStore('catalog').get('current');
          get.onsuccess = () => {
            db.close();
            resolveStored((get.result as Stored) ?? null);
          };
          get.onerror = () => reject(get.error);
        };
      }),
  );
const cacheNames = (page: Page): Promise<string[]> => page.evaluate(() => caches.keys());
const hasWaitingWorker = (page: Page): Promise<boolean> =>
  page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting != null);

/** Online first visit: list shown, service worker in control, catalog stored; clock skew installed. */
async function prime(page: Page): Promise<void> {
  await installClockSkew(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(listLinks(page)).toHaveCount(total);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expect.poll(() => readStored(page)).not.toBeNull();
}

/** The new catalog state arrives during the session: server changed, app returns to the foreground. */
async function newCatalogArrives(page: Page, appServer: AppServer, text = withoutVictim.text) {
  appServer.setCatalog({ body: text });
  await resume(page);
  await expect(notice(page, texts('de').updates.catalogUpdate.text)).toBeVisible({
    timeout: SETTLE_MS,
  });
}

/** A new app version is on the server and the browser has it waiting. */
async function newAppVersionArrives(page: Page, appServer: AppServer, tag = 'v2') {
  appServer.setSwVariant(tag);
  await resume(page);
  await expect(notice(page, texts('de').updates.appUpdate.text)).toBeVisible({
    timeout: SETTLE_MS,
  });
}

async function expectNoNotices(page: Page) {
  for (const lang of LANGS) {
    const u = texts(lang).updates;
    await expect(page.getByText(u.catalogUpdate.text, { exact: true })).toHaveCount(0);
    await expect(page.getByText(u.appUpdate.text, { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: u.catalogUpdate.action })).toHaveCount(0);
    await expect(page.getByRole('button', { name: u.appUpdate.action })).toHaveCount(0);
  }
}

// ---------------------------------------------------------------------------------------------------------------

test.describe('US-008 catalog update: next start, notice, apply', () => {
  test('US-008/AK-1: a state saved in the background is shown at the next start (list, detail, catalog date)', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    appServer.setCatalog({ body: withoutVictim.text });
    const before = appServer.requests(catalogPath);
    await page.reload();
    // the running start still shows the old state; the background check saves the new one
    await expect(listLinks(page)).toHaveCount(total);
    await expect.poll(() => appServer.requests(catalogPath)).toBeGreaterThan(before);
    await expect.poll(async () => (await readStored(page))?.text).toBe(withoutVictim.text);
    // next open
    await page.reload();
    await expect(listLinks(page)).toHaveCount(withoutVictim.materials.length);
    expect(await hrefs(page)).not.toContain(hrefOf(victim));
    expect(await textOf(dateLine(page))).toBe(expectedCatalogLine('de', newVersion));
    // details: the removed material is gone, another one opens
    const other = withoutVictim.materials[0]!;
    await page.goto(`/${hrefOf(victim)}`);
    await expect(
      page.getByText((texts('de').detail.notFound as unknown as { title: string }).title),
    ).toBeVisible();
    await page.goto(`/${hrefOf(other)}`);
    await expect(heading(page)).toHaveText(other.name);
  });

  test('US-008/AK-2: a state saved during the session shows the notice; list, search, filter and scroll stay unchanged', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    await startAnnouncementLog(page);
    // a state the user is working in: search, filter, scroll
    const term = '1.';
    await searchBox(page).fill(term);
    await elementSelect(page).selectOption('Mn');
    await expect
      .poll(async () => (await hrefs(page)).length)
      .toBe(all.filter((m) => matchesTerm(m, term) && hasElement(m, 'Mn')).length);
    await page.evaluate(() => window.scrollTo(0, 120));
    const snapshot = async () => ({
      hrefs: await hrefs(page),
      count: await textOf(resultCount(page)),
      term: await searchBox(page).inputValue(),
      element: await elementSelect(page).inputValue(),
      // Scroll position as the user sees it: where the first visible entry sits on the screen.
      // (window.scrollY alone is not comparable: Chromium's scroll anchoring changes it to keep the view still.)
      anchorTop: await page.evaluate(() => {
        const first = [...document.querySelectorAll('main a[href^="#/material/"]')].find(
          (a) => a.getBoundingClientRect().bottom > 0,
        );
        return Math.round(first?.getBoundingClientRect().top ?? NaN);
      }),
      hash: await page.evaluate(() => window.location.hash),
    });
    const before = await snapshot();
    await markSession(page);
    const nav = await sessionState(page);

    await newCatalogArrives(page, appServer);
    await expect(button(page, texts('de').updates.catalogUpdate.action)).toBeVisible();
    expect(await snapshot()).toEqual(before);
    expect(await sessionState(page)).toEqual(nav);
    // the notice is announced once, by its own region
    const catalogNotice = norm(texts('de').updates.catalogUpdate.text);
    expect(await spokenTexts(page)).toEqual([
      { region: `status:${catalogNotice}`, text: catalogNotice, live: 'polite' },
    ]);
  });

  test('US-008/AK-3: "Jetzt anzeigen" shows the new state without reload, notice gone, search kept, filter value without a match reset, focus on the heading', async ({
    page,
    appServer,
  }) => {
    // an element that the new state no longer offers at all
    const gone = 'V';
    expect(all.some((m) => hasElement(m, gone))).toBe(true);
    const next = derive((m) => !hasElement(m, gone));
    const term = all.find((m) => hasElement(m, gone))!.number.slice(0, 2);
    expect(next.materials.some((m) => matchesTerm(m, term))).toBe(true);

    await prime(page);
    await searchBox(page).fill(term);
    await elementSelect(page).selectOption(gone);
    await expect
      .poll(async () => (await hrefs(page)).length)
      .toBe(all.filter((m) => matchesTerm(m, term) && hasElement(m, gone)).length);
    await markSession(page);
    const nav = await sessionState(page);

    await newCatalogArrives(page, appServer, next.text);
    await button(page, texts('de').updates.catalogUpdate.action).click();

    // new state, without reload
    const expected = next.materials
      .filter((m) => matchesTerm(m, term))
      .map(hrefOf)
      .sort();
    await expect.poll(async () => (await hrefs(page)).sort()).toEqual(expected);
    expect(await sessionState(page)).toEqual(nav);
    expect(await textOf(dateLine(page))).toBe(expectedCatalogLine('de', newVersion));
    // notice gone, search kept, vanished filter value reset (select and address)
    await expect(notice(page, texts('de').updates.catalogUpdate.text)).toHaveCount(0);
    await expect(button(page, texts('de').updates.catalogUpdate.action)).toHaveCount(0);
    await expect(searchBox(page)).toHaveValue(term);
    await expect(elementSelect(page)).toHaveValue('');
    await expect(elementSelect(page).locator(`option[value="${gone}"]`)).toHaveCount(0);
    expect(await page.evaluate(() => window.location.hash)).not.toContain(`=${gone}`);
    // focus lands on the heading of the view (the pressed button is gone)
    await expect(page.locator('main h1')).toBeFocused();
    await expect(page.locator('main h1')).toHaveText(texts('de').overview.title);
  });

  test('US-008/AK-3: a filter value the new state still offers is kept', async ({
    page,
    appServer,
  }) => {
    const term = '1.';
    await prime(page);
    await searchBox(page).fill(term);
    await elementSelect(page).selectOption('Mn');
    await newCatalogArrives(page, appServer);
    await button(page, texts('de').updates.catalogUpdate.action).click();
    const expected = withoutVictim.materials
      .filter((m) => matchesTerm(m, term) && hasElement(m, 'Mn'))
      .map(hrefOf)
      .sort();
    expect(expected.length).toBeGreaterThan(0);
    await expect.poll(async () => (await hrefs(page)).sort()).toEqual(expected);
    await expect(searchBox(page)).toHaveValue(term);
    await expect(elementSelect(page)).toHaveValue('Mn');
  });

  test('US-008/AK-4: detail view of a material that is gone: "nicht gefunden" with a button to the overview', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    await page.locator(`main a[href="${hrefOf(victim)}"]`).click();
    await expect(heading(page)).toHaveText(victim.name);
    await markSession(page);
    // the notice is also visible in the detail view; the open view stays until the user takes over
    await newCatalogArrives(page, appServer);
    await expect(heading(page)).toHaveText(victim.name);
    await button(page, texts('de').updates.catalogUpdate.action).click();
    const nf = texts('de').detail.notFound as unknown as {
      title: string;
      toOverview: string;
    };
    await expect(page.getByText(nf.title)).toBeVisible();
    await expect(
      page.getByRole('link', { name: nf.toOverview }).or(button(page, nf.toOverview)),
    ).toBeVisible();
    await page.getByRole('link', { name: nf.toOverview }).or(button(page, nf.toOverview)).click();
    await expect(listLinks(page)).toHaveCount(withoutVictim.materials.length);
    expect((await sessionState(page)).mark).toBe('same-document');
  });
});

// ---------------------------------------------------------------------------------------------------------------

test.describe('US-008 manual check', () => {
  type Case = {
    name: string;
    setup: (s: AppServer) => void;
    expected: 'current' | 'updated' | 'offline';
  };
  const cases: Case[] = [
    { name: 'catalog unchanged', setup: (s) => s.setCatalog('dist'), expected: 'current' },
    {
      name: 'catalog changed',
      setup: (s) => s.setCatalog({ body: withoutVictim.text }),
      expected: 'updated',
    },
    { name: 'network down', setup: (s) => s.setNetwork('down'), expected: 'offline' },
    { name: 'connection hangs', setup: (s) => s.setCatalog('hang'), expected: 'offline' },
  ];

  for (const lang of LANGS) {
    for (const c of cases) {
      test(`US-008/AK-5: "${c.name}": result announced once, within 10 s (${lang})`, async ({
        page,
        appServer,
      }) => {
        const u = texts(lang).updates;
        await prime(page);
        if (lang !== 'de') await selectLanguage(page, lang);
        await startAnnouncementLog(page);
        c.setup(appServer);
        const start = Date.now();
        await button(page, u.check.action).click();
        await expect(checkResult(page)).toHaveText(u.check[c.expected], {
          timeout: CHECK_BUDGET_MS,
        });
        const elapsed = Date.now() - start;
        console.log(`US-008/AK-5 ${c.name} (${lang}): result after ${elapsed} ms`);
        expect(elapsed).toBeLessThanOrEqual(CHECK_BUDGET_MS);
        await expect(button(page, u.check.action)).toBeEnabled();

        // exactly one effective live region says the result (the progress text "checking" is no result)
        const spoken = (await spokenTexts(page)).filter((a) => a.text !== norm(u.check.checking));
        const resultText = norm(
          c.expected === 'updated' ? u.catalogUpdate.text : u.check[c.expected],
        );
        expect(spoken.map((a) => a.text)).toEqual([resultText]);
        if (c.expected === 'updated') {
          expect(spoken[0]!.region).toBe(`status:${resultText}`);
          await expect(checkResult(page)).toHaveAttribute('aria-live', 'off');
          await expect(button(page, u.catalogUpdate.action)).toBeVisible();
        } else {
          expect(spoken[0]!.region).toBe('check-result');
          await expect(checkResult(page)).toHaveAttribute('aria-live', 'polite');
          await expect(notice(page, u.catalogUpdate.text)).toHaveCount(0);
        }
        if (c.expected === 'offline') {
          // the hint shows the state but is silent while the manual result is on screen
          await expect(offlineHint(page)).toHaveText(
            new RegExp(norm(texts(lang).offline.offlineHint).split(' ')[0]!),
          );
          await expect(offlineHint(page)).toHaveAttribute('aria-live', 'off');
        }
      });
    }
  }

  test('US-008/AK-5: the server is really asked (one catalog request per manual check)', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    const before = appServer.requests(catalogPath);
    await button(page, texts('de').updates.check.action).click();
    await expect(checkResult(page)).toHaveText(texts('de').updates.check.current);
    expect(appServer.requests(catalogPath)).toBe(before + 1);
  });

  test('US-008/AK-5: a second check while the notice is already shown says the result once more, quietly for the notice', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    await newCatalogArrives(page, appServer);
    await startAnnouncementLog(page);
    await button(page, texts('de').updates.check.action).click();
    await expect(checkResult(page)).toHaveText(texts('de').updates.check.updated);
    const spoken = (await spokenTexts(page)).filter(
      (a) => a.text !== norm(texts('de').updates.check.checking),
    );
    expect(spoken.map((a) => a.text)).toEqual([norm(texts('de').updates.check.updated)]);
    expect(spoken[0]!.region).toBe('check-result');
  });

  test('US-008/AK-5: a "current" result is dropped when a later check finds the connection down; the hint is then announced once', async ({
    page,
    appServer,
  }) => {
    const u = texts('de');
    await prime(page);
    await button(page, u.updates.check.action).click();
    await expect(checkResult(page)).toHaveText(u.updates.check.current);
    await startAnnouncementLog(page);
    appServer.setNetwork('down');
    await resume(page);
    await expect(offlineHint(page)).not.toBeEmpty();
    await expect(checkResult(page)).toBeEmpty();
    await expect(offlineHint(page)).toHaveAttribute('aria-live', 'polite');
    const spoken = await spokenTexts(page);
    expect(spoken.map((a) => a.text)).toEqual([norm(u.offline.offlineHint)]);
    expect(spoken[0]!.region).toBe('offline-hint');
  });

  test('US-008/AK-5: an "offline" result is dropped when the connection is back; hint and result are both gone', async ({
    page,
    appServer,
  }) => {
    const u = texts('de');
    await prime(page);
    appServer.setNetwork('down');
    await button(page, u.updates.check.action).click();
    await expect(checkResult(page)).toHaveText(u.updates.check.offline);
    await expect(offlineHint(page)).toHaveAttribute('aria-live', 'off');
    appServer.setNetwork('up');
    await comeOnline(page);
    await expect(offlineHint(page)).toBeEmpty();
    await expect(checkResult(page)).toBeEmpty();
  });

  test('US-008/AK-6: after an error result the offline hint is not muted (only an "offline" result or a running check mutes it)', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    appServer.setCatalog({ body: invalidText });
    await button(page, texts('de').updates.check.action).click();
    await expect(checkResult(page)).toHaveText(texts('de').updates.check.failed);
    await expect(offlineHint(page)).toHaveAttribute('aria-live', 'polite');
  });

  for (const [name, setup] of [
    ['invalid catalog', (s: AppServer) => s.setCatalog({ body: invalidText })],
    ['connection aborted midway (incomplete)', (s: AppServer) => s.setCatalog('abort-midway')],
  ] as const) {
    test(`US-008/AK-6: ${name}: stored state unchanged, error message with "Erneut versuchen"`, async ({
      page,
      appServer,
    }) => {
      const u = texts('de').updates;
      await prime(page);
      const stored = await readStored(page);
      const shown = await hrefs(page);
      await startAnnouncementLog(page);
      setup(appServer);
      await button(page, u.check.action).click();
      await expect(checkResult(page)).toHaveText(u.check.failed, { timeout: CHECK_BUDGET_MS });
      await expect(button(page, u.check.retry)).toBeVisible();
      await expect(checkResult(page)).toHaveAttribute('aria-live', 'polite');
      expect((await readStored(page))?.text).toBe(stored!.text);
      expect(await hrefs(page)).toEqual(shown);
      await expect(notice(page, u.catalogUpdate.text)).toHaveCount(0);
      // a failure is not a missing connection
      await expect(offlineHint(page)).toBeEmpty();
      expect((await spokenTexts(page)).filter((a) => a.text === norm(u.check.failed))).toHaveLength(
        1,
      );

      // retry with a healthy server: current again, retry gone, focus not lost
      appServer.setCatalog('dist');
      await button(page, u.check.retry).click();
      await expect(checkResult(page)).toHaveText(u.check.current, { timeout: CHECK_BUDGET_MS });
      await expect(button(page, u.check.retry)).toHaveCount(0);
      await expect(button(page, u.check.action)).toBeFocused();
      expect((await readStored(page))?.text).toBe(stored!.text);
    });
  }
});

// ---------------------------------------------------------------------------------------------------------------

test.describe('US-008 app version', () => {
  test('US-008/AK-7: a new app version shows the notice with "Jetzt neu laden" and does not reload by itself', async ({
    page,
    appServer,
  }) => {
    const u = texts('de').updates;
    await prime(page);
    await markSession(page);
    const nav = await sessionState(page);
    await startAnnouncementLog(page);
    await searchBox(page).fill('1.');
    await newAppVersionArrives(page, appServer);
    await expect(button(page, u.appUpdate.action)).toBeVisible();
    await expect.poll(() => hasWaitingWorker(page)).toBe(true);
    // the app does not reload while the user works
    await page.waitForTimeout(NO_AUTO_RELOAD_MS);
    expect(await sessionState(page)).toEqual(nav);
    await expect(searchBox(page)).toHaveValue('1.');
    await expect(notice(page, u.appUpdate.text)).toBeVisible();
    // announced once by its own region
    expect(await spokenTexts(page)).toEqual([
      { region: `status:${norm(u.appUpdate.text)}`, text: norm(u.appUpdate.text), live: 'polite' },
    ]);
  });

  test('US-008/AK-7: without a new version there is no notice', async ({ page }) => {
    await prime(page);
    await resume(page);
    await page.waitForLoadState('networkidle');
    await expectNoNotices(page);
  });

  test('US-008/AK-8: "Jetzt neu laden" starts the new version, language stays, notice gone', async ({
    page,
    appServer,
  }) => {
    const fr = texts('fr');
    await prime(page);
    await selectLanguage(page, 'fr');
    const oldCache = `wk-app-${appServer.swVersion()}`;
    expect(await cacheNames(page)).toEqual([oldCache]);
    appServer.setSwVariant('v2');
    const newCache = `wk-app-${appServer.swVersion()}`;
    expect(newCache).not.toBe(oldCache);
    await resume(page);
    await expect(notice(page, fr.updates.appUpdate.text)).toBeVisible({ timeout: SETTLE_MS });
    await markSession(page);
    await button(page, fr.updates.appUpdate.action).click();
    // the page reloads (the mark of the old document is lost) and the new version is active
    await page.waitForFunction(
      () => (window as unknown as { __session?: string }).__session === undefined,
    );
    await expect(listLinks(page)).toHaveCount(total);
    await expect.poll(() => cacheNames(page)).toEqual([newCache]);
    await expect(heading(page)).toHaveText(fr.overview.title);
    await expect(notice(page, fr.updates.appUpdate.text)).toHaveCount(0);
    await expectNoNotices(page);
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('fr');
  });

  test('US-008/AK-9: approximation - ignoring the notice, closing everything and opening again runs the new version', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    const oldCache = `wk-app-${appServer.swVersion()}`;
    const newTag = 'v2';
    appServer.setSwVariant(newTag);
    const newCache = `wk-app-${appServer.swVersion()}`;
    await resume(page);
    await expect(notice(page, texts('de').updates.appUpdate.text)).toBeVisible({
      timeout: SETTLE_MS,
    });
    // installed but waiting: the old version still owns its cache and runs
    await expect.poll(() => hasWaitingWorker(page)).toBe(true);
    expect(await cacheNames(page)).toContain(oldCache);
    // "completely quit": no page of the context stays open; the notice was ignored
    const context = page.context();
    await page.close();
    const fresh = await context.newPage();
    await fresh.goto('/');
    await expect(listLinks(fresh)).toHaveCount(total);
    await expect.poll(() => cacheNames(fresh), { timeout: SETTLE_MS }).toEqual([newCache]);
    await expectNoNotices(fresh);
  });
});

// ---------------------------------------------------------------------------------------------------------------

test.describe('US-008 notices: language, size, contrast, no overlay', () => {
  /** Worst case on one screen: app notice, catalog notice and a failed manual check with the retry button. */
  async function showEverything(page: Page, appServer: AppServer, lang: Lang) {
    await prime(page);
    if (lang !== 'de') await selectLanguage(page, lang);
    const u = texts(lang).updates;
    appServer.setSwVariant('v2');
    appServer.setCatalog({ body: withoutVictim.text });
    await resume(page);
    await expect(notice(page, u.appUpdate.text)).toBeVisible({ timeout: SETTLE_MS });
    await expect(notice(page, u.catalogUpdate.text)).toBeVisible({ timeout: SETTLE_MS });
    appServer.setCatalog({ body: invalidText });
    await button(page, u.check.action).click();
    await expect(checkResult(page)).toHaveText(u.check.failed, { timeout: CHECK_BUDGET_MS });
    await expect(button(page, u.check.retry)).toBeVisible();
  }

  for (const lang of LANGS) {
    test(`US-008/AK-10: all notices and buttons exist in ${lang} with the texts of the locale file`, async ({
      page,
      appServer,
    }) => {
      const u = texts(lang).updates;
      await showEverything(page, appServer, lang);
      for (const t of [u.appUpdate, u.catalogUpdate]) {
        await expect(notice(page, t.text)).toBeVisible();
        await expect(button(page, t.action)).toBeVisible();
      }
      await expect(button(page, u.check.action)).toBeVisible();
      await expect(button(page, u.check.retry)).toBeVisible();
      // language-specific: nothing of the other language is left over
      const other = texts(lang === 'de' ? 'fr' : 'de').updates;
      await expect(button(page, other.appUpdate.action)).toHaveCount(0);
      await expect(button(page, other.catalogUpdate.action)).toHaveCount(0);
    });

    for (const colorScheme of ['light', 'dark'] as const) {
      test(`US-008/AK-10: no WCAG 2.2 AA violation (contrast, names, roles) with all notices (${lang}, ${colorScheme})`, async ({
        page,
        appServer,
      }) => {
        await page.emulateMedia({ colorScheme });
        await showEverything(page, appServer, lang);
        await expectNoA11yViolations(page);
      });
    }

    test(`US-008/AK-10: touch targets >= 44 px, nothing covered, notices in the page flow (${lang})`, async ({
      page,
      appServer,
    }) => {
      await showEverything(page, appServer, lang);
      await expectTouchTargets(page);
      expect(await coveredControls(page)).toEqual([]);
      const u = texts(lang).updates;
      for (const text of [u.appUpdate.text, u.catalogUpdate.text]) {
        const position = await notice(page, text).evaluate((el) => {
          for (let n: Element | null = el; n; n = n.parentElement) {
            const p = getComputedStyle(n).position;
            if (p === 'fixed' || p === 'sticky') return p;
          }
          return 'flow';
        });
        expect(position, `notice "${text}" must not float over content`).toBe('flow');
      }
    });
  }

  for (const width of [320, 390, 430]) {
    for (const lang of LANGS) {
      test(`US-008/AK-10: ${width} px, text 200 %, all notices visible: no horizontal scrolling, nothing covered (${lang})`, async ({
        page,
        appServer,
      }) => {
        await page.setViewportSize({ width, height: 700 });
        await showEverything(page, appServer, lang);
        await forceWideFont(page, 200);
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
        await expectTouchTargets(page);
        expect(await coveredControls(page)).toEqual([]);
        for (const text of [
          texts(lang).updates.appUpdate.text,
          texts(lang).updates.catalogUpdate.text,
        ]) {
          const box = (await notice(page, text).boundingBox())!;
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
        }
      });
    }
  }

  test('US-008/AK-10: with 200 % text the controls below the notices stay reachable (search box usable)', async ({
    page,
    appServer,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await showEverything(page, appServer, 'de');
    await forceWideFont(page, 200);
    await searchBox(page).scrollIntoViewIfNeeded();
    await searchBox(page).fill('1.');
    await expect(searchBox(page)).toHaveValue('1.');
  });
});

// ---------------------------------------------------------------------------------------------------------------

test.describe('US-008 no notices without a usable catalog', () => {
  async function expectNothingOffered(page: Page) {
    await expectNoNotices(page);
    for (const lang of LANGS) {
      await expect(button(page, texts(lang).updates.check.action)).toHaveCount(0);
      await expect(page.getByText(texts(lang).offline.offlineHint)).toHaveCount(0);
    }
    await expect(offlineHint(page)).toHaveCount(0);
  }

  test('US-008/AK-11: while the catalog loads there are no notices', async ({
    page,
    appServer,
  }) => {
    appServer.setCatalog('hang');
    await page.goto('/');
    await expect(page.getByText(texts('de').status.loading as unknown as string)).toBeVisible();
    await expectNothingOffered(page);
  });

  test('US-008/AK-11: an unloadable catalog shows no notices', async ({ page, appServer }) => {
    appServer.setCatalog({ status: 500 });
    await page.goto('/');
    await expect(page.getByRole('alert')).toBeVisible({ timeout: CHECK_BUDGET_MS });
    await expectNothingOffered(page);
  });

  test('US-008/AK-11: an empty catalog shows no notices, even with a new catalog and a new app version ready', async ({
    page,
    appServer,
  }) => {
    appServer.setCatalog({ body: emptyText });
    await installClockSkew(page);
    await page.goto('/');
    await expect(
      page.getByText((texts('de').status.empty as unknown as { title: string }).title),
    ).toBeVisible();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    // the situation of AK-2 and AK-7 really exists: new app version waiting, new catalog on the server
    appServer.setSwVariant('v2');
    appServer.setCatalog('dist');
    const before = appServer.requests(catalogPath);
    await resume(page);
    await expect.poll(() => hasWaitingWorker(page), { timeout: SETTLE_MS }).toBe(true);
    await expect
      .poll(() => appServer.requests(catalogPath), { timeout: SETTLE_MS })
      .toBeGreaterThan(before);
    await page.waitForLoadState('networkidle');
    await expect(
      page.getByText((texts('de').status.empty as unknown as { title: string }).title),
    ).toBeVisible();
    await expectNothingOffered(page);
    // the same for the language switch
    await selectLanguage(page, 'fr');
    await expectNothingOffered(page);
  });
});
