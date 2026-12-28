import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test, type AppServer } from './support/app-server';

// Task US-006/T2: offline acceptance tests (ADR-0006 "Aenderung Release 2", ADR-0009 section 2).
// The network is controlled by the test server (e2e/support/app-server.ts), never by the browser
// (guard G15: no browser offline switch and no request interception in e2e/offline-*.spec.ts).
// Expectations are derived from data (catalog, locale files, dist, server state), not hard-coded.
// Every Playwright test has a fresh context, so each test starts without a stored catalog.
test.use({ serviceWorkers: 'allow', locale: 'de-DE' });

// Central time limits (requirements, not waits).
/** NFR-12: list visible within 3 s (US-006/AK-1, AK-6). */
const LIST_BUDGET_MS = 3000;
/** NFR-10: error message within 10 s (US-006/AK-5). */
const ERROR_BUDGET_MS = 10000;
/** Test-only: how long a background check may take until the server has seen its request. */
const CHECK_SETTLE_MS = 5000;

interface Tree {
  [key: string]: Tree & string;
}
const readJson = <T>(file: string): T =>
  JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8')) as T;
type Entry = { element: string; balance?: true };
type Material = {
  id: string;
  number: string;
  name: string;
  group: string;
  standard: string;
  sourceId: string;
  designations?: { system: string; value: string }[];
  composition: Entry[];
};
type FullCatalog = {
  schemaVersion: string;
  groups: { id: string; order: number }[];
  sources: { id: string; title: string; publisher: string; license: string }[];
  materials: Material[];
};
const deliveredText = readFileSync(resolve(process.cwd(), 'public/data/catalog.json'), 'utf8');
const full = JSON.parse(deliveredText) as FullCatalog;
const all = full.materials;
const total = all.length;
const catalogPath = '/data/catalog.json';

type Lang = 'de' | 'fr';
const L = (lang: Lang) => ({
  search: readJson<Tree>(`src/i18n/locales/${lang}/search.json`),
  detail: readJson<Tree>(`src/i18n/locales/${lang}/detail.json`),
  equivalents: readJson<Tree>(`src/i18n/locales/${lang}/equivalents.json`),
  status: readJson<Tree>(`src/i18n/locales/${lang}/status.json`),
  language: readJson<Tree>(`src/i18n/locales/${lang}/language.json`),
  overview: readJson<Tree>(`src/i18n/locales/${lang}/overview.json`),
  meta: readJson<{ nativeName: string }>(`src/i18n/locales/${lang}/meta.json`),
  names: readJson<{ group: Record<string, string>; element: Record<string, string> }>(
    `src/i18n/locales/${lang}/catalog.json`,
  ),
});
const de = L('de');
const fr = L('fr');

const links = (page: Page) => page.locator('main a[href^="#/material/"]');
const header = (page: Page) => page.locator('header[data-slot="app-header"]');
const searchInput = (page: Page, l: Lang = 'de') =>
  page.getByLabel(L(l).search.term.label, { exact: true });
const groupSelect = (page: Page, l: Lang = 'de') =>
  page.getByLabel(L(l).search.group.label, { exact: true });
const elementSelect = (page: Page, l: Lang = 'de') =>
  page.getByLabel(L(l).search.element.label, { exact: true });
const hrefOf = (m: Material) => `#/material/${encodeURIComponent(m.id)}`;
const detailUrl = (m: Material) => `/${hrefOf(m)}`;
const spaceNorm = (s: string) => s.replace(/\s+/g, ' ').trim();

// Independent re-statement of US-002 matching: ignore case, whitespace, dots and hyphens.
const norm = (s: string) => s.toLowerCase().replace(/[\s.-]/g, '');
const matchesTerm = (m: Material, term: string) =>
  [m.number, m.name, ...(m.designations ?? []).map((d) => d.value)].some((c) =>
    norm(c).includes(norm(term)),
  );

async function expectList(page: Page, expected: Material[]) {
  await expect
    .poll(async () =>
      (await links(page).evaluateAll((els) => els.map((e) => e.getAttribute('href')))).sort(),
    )
    .toEqual(expected.map(hrefOf).sort());
}

async function waitForServiceWorkerControl(page: Page): Promise<void> {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

// IndexedDB helpers: database `werkstoffkompass`, store `catalog`, key `current`, value { text, savedAt } (ADR-0009).
// They open with version 1 and create the store like the app, so they never leave a store-less database behind.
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
const writeStored = (page: Page, text: string): Promise<void> =>
  page.evaluate(
    (value) =>
      new Promise<void>((resolveWrite, reject) => {
        const open = indexedDB.open('werkstoffkompass', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('catalog');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction('catalog', 'readwrite');
          tx.objectStore('catalog').put(
            { text: value, savedAt: new Date().toISOString() },
            'current',
          );
          tx.oncomplete = () => {
            db.close();
            resolveWrite();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    text,
  );
const deleteDatabase = (page: Page): Promise<void> =>
  page.evaluate(
    () =>
      new Promise<void>((resolveDelete, reject) => {
        const del = indexedDB.deleteDatabase('werkstoffkompass');
        del.onsuccess = () => resolveDelete();
        del.onerror = () => reject(del.error);
        // "blocked" only says that a short-lived connection of the app is still open (background read or
        // write); the deletion completes as soon as it closes, so wait for success instead of failing.
        del.onblocked = () => undefined;
      }),
  );

/** Online first visit: list shown, service worker in control, catalog saved (the state "gespeicherter Stand"). */
async function prime(page: Page): Promise<NonNullable<Stored>> {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(links(page)).toHaveCount(total);
  await waitForServiceWorkerControl(page);
  await expect.poll(() => readStored(page)).not.toBeNull();
  return (await readStored(page))!;
}

/** The background check of a start from the store is finished: the server saw the request and the page is idle. */
async function expectCheckDone(page: Page, appServer: AppServer, before: number) {
  await expect
    .poll(() => appServer.requests(catalogPath), { timeout: CHECK_SETTLE_MS })
    .toBe(before + 1);
  await page.waitForLoadState('networkidle');
}

/** Delivered catalog without its last material that has Mn: a "new state" derived in memory, never written to a file. */
const victim = [...all].reverse().find((m) => m.composition.some((e) => e.element === 'Mn'))!;
const derivedText = JSON.stringify(
  { ...full, materials: all.filter((m) => m.id !== victim.id) },
  null,
  2,
);

test.describe('US-006 catalog offline', () => {
  test('US-006/AK-1: stored catalog, no network: same number of materials, no error, list within 3 s', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    appServer.setNetwork('down');
    const start = Date.now();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(links(page)).toHaveCount(total, { timeout: LIST_BUDGET_MS });
    const elapsed = Date.now() - start;
    console.log(`US-006/AK-1 offline start to list: ${elapsed} ms`);
    expect(elapsed).toBeLessThanOrEqual(LIST_BUDGET_MS);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByText(de.status.error.title)).toHaveCount(0);
  });

  test('US-006/AK-1: also after a reload and in a new page of the same context', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    appServer.setNetwork('down');
    await page.reload();
    await expect(links(page)).toHaveCount(total, { timeout: LIST_BUDGET_MS });
    const fresh = await page.context().newPage();
    await fresh.goto('/');
    await expect(links(fresh)).toHaveCount(total, { timeout: LIST_BUDGET_MS });
  });

  test('US-006/AK-2: search, group and element filter offline give the counts computed from the data', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    appServer.setNetwork('down');
    await page.reload();
    await expectList(page, all);

    const term = '1.43';
    await searchInput(page).fill(term);
    const byTerm = all.filter((m) => matchesTerm(m, term));
    expect(byTerm.length).toBeGreaterThan(0);
    await expectList(page, byTerm);

    await searchInput(page).fill('');
    const group = full.groups[1]!.id;
    await groupSelect(page).selectOption(group);
    const byGroup = all.filter((m) => m.group === group);
    await expectList(page, byGroup);

    await elementSelect(page).selectOption('Mo');
    const both = byGroup.filter((m) => m.composition.some((e) => e.element === 'Mo'));
    await expectList(page, both);

    await searchInput(page).fill('zzz-nothing');
    await expectList(page, []);
    await expect(page.getByText(de.search.none.title)).toBeVisible();
    await page.getByRole('button', { name: de.search.none.reset }).click();
    await expectList(page, all);
  });

  test('US-006/AK-3: detail address opened offline shows metadata, element table and source', async ({
    page,
    appServer,
  }) => {
    const m = all.find((x) => x.designations?.length)!;
    const src = full.sources.find((s) => s.id === m.sourceId)!;
    await prime(page);
    appServer.setNetwork('down');
    const fresh = await page.context().newPage();
    await fresh.goto(detailUrl(m));
    await expect(fresh.getByRole('heading', { level: 1 })).toHaveText(m.name);
    const main = fresh.locator('main');
    for (const [label, value] of [
      [de.detail.meta.number, m.number],
      [de.detail.meta.group, de.names.group[m.group]!],
      [de.detail.meta.standard, m.standard],
    ] as const) {
      await expect(main.locator('dt', { hasText: label }).first()).toBeVisible();
      await expect(main.locator('dd', { hasText: value }).first()).toBeVisible();
    }
    // designations are shown in the section "equivalents" (US-009/AK-1) as dt (system) / dd (value) pairs
    const region = fresh.getByRole('region', { name: de.equivalents.heading, exact: true });
    for (const d of m.designations!) {
      const row = region.locator('dl > div', { has: fresh.locator('dt', { hasText: d.system }) });
      await expect(row.locator('dd', { hasText: d.value }).first()).toBeVisible();
    }
    const rows = fresh.getByRole('table').locator('tbody tr');
    await expect(rows).toHaveCount(m.composition.length);
    for (let i = 0; i < m.composition.length; i++) {
      const cells = (await rows.nth(i).locator('th, td').allInnerTexts()).map(spaceNorm);
      expect(cells[0]).toBe(m.composition[i]!.element);
      expect(cells[1]).toBe(de.names.element[m.composition[i]!.element]);
    }
    const section = fresh.getByRole('region', { name: de.detail.source.heading });
    await expect(section).toContainText(src.title);
    await expect(section).toContainText(src.publisher);
    await expect(section).toContainText(src.license);
    await expect(section).toContainText(de.detail.source.disclaimer);
  });

  test('US-006/AK-3: tapping an entry offline opens the detail view', async ({
    page,
    appServer,
  }) => {
    const m = all[0]!;
    await prime(page);
    appServer.setNetwork('down');
    await page.reload();
    await expectList(page, all);
    await page.locator(`main a[href="${hrefOf(m)}"]`).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(m.name);
    await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(m.composition.length);
    await expect(page.getByRole('region', { name: de.detail.source.heading })).toBeVisible();
  });

  test('US-005/AK-2: detail address opened without network now shows the material (needs the stored catalog)', async ({
    page,
    appServer,
  }) => {
    const m = all[0]!;
    await prime(page);
    appServer.setNetwork('down');
    const fresh = await page.context().newPage();
    await fresh.goto(detailUrl(m));
    await expect(header(fresh)).toBeVisible();
    await expect(fresh.getByRole('heading', { level: 1 })).toHaveText(m.name);
    expect(await fresh.evaluate(() => window.location.hash)).toBe(hrefOf(m));
  });

  test('US-006/AK-4: switching the language offline changes group and element names and catalog texts', async ({
    page,
    appServer,
  }) => {
    const m = all.find((x) => x.designations?.length)!;
    await prime(page);
    appServer.setNetwork('down');
    await page.reload();
    await expectList(page, all);
    await header(page)
      .getByRole('group', { name: de.language.label })
      .getByRole('button', { name: fr.meta.nativeName })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.overview.title);
    for (const g of full.groups) {
      await expect(groupSelect(page, 'fr').locator(`option[value="${g.id}"]`)).toHaveText(
        fr.names.group[g.id]!,
      );
    }
    await expectList(page, all);
    await page.locator(`main a[href="${hrefOf(m)}"]`).click();
    await expect(page.getByRole('heading', { name: fr.detail.composition.heading })).toBeVisible();
    const first = m.composition[0]!.element;
    await expect(
      page.getByRole('table').locator('tbody tr').first().locator('th, td').nth(1),
    ).toHaveText(fr.names.element[first]!);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('US-006/AK-5: no stored catalog and no network: error with retry within 10 s, no list', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    await deleteDatabase(page);
    appServer.setNetwork('down');
    const start = Date.now();
    await page.reload();
    await expect(page.getByRole('alert')).toContainText(de.status.error.title, {
      timeout: ERROR_BUDGET_MS,
    });
    const elapsed = Date.now() - start;
    console.log(`US-006/AK-5 error after: ${elapsed} ms`);
    expect(elapsed).toBeLessThanOrEqual(ERROR_BUDGET_MS);
    await expect(page.getByRole('button', { name: de.status.error.retry })).toBeVisible();
    await expect(links(page)).toHaveCount(0);
    await expect(page.getByText(de.status.empty.title)).toHaveCount(0);
  });

  test('US-006/AK-5: no stored catalog and a hanging network: error with retry within 10 s', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    await deleteDatabase(page);
    appServer.setCatalog('hang');
    const start = Date.now();
    await page.reload();
    await expect(page.getByRole('alert')).toContainText(de.status.error.title, {
      timeout: ERROR_BUDGET_MS,
    });
    const elapsed = Date.now() - start;
    console.log(`US-006/AK-5 hanging network, error after: ${elapsed} ms`);
    expect(elapsed).toBeLessThanOrEqual(ERROR_BUDGET_MS);
    await expect(page.getByRole('button', { name: de.status.error.retry })).toBeVisible();
    await expect(links(page)).toHaveCount(0);
  });

  test('US-006/AK-5: retry after the network is back loads and stores the catalog', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    await deleteDatabase(page);
    appServer.setNetwork('down');
    await page.reload();
    await expect(page.getByRole('alert')).toBeVisible({ timeout: ERROR_BUDGET_MS });
    appServer.setNetwork('up');
    await page.getByRole('button', { name: de.status.error.retry }).click();
    await expect(links(page)).toHaveCount(total);
    await expect.poll(() => readStored(page)).not.toBeNull();
  });

  test('US-006/AK-6: stored catalog and a hanging network: list within 3 s', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    appServer.setCatalog('hang');
    const start = Date.now();
    await page.reload();
    await expect(links(page)).toHaveCount(total, { timeout: LIST_BUDGET_MS });
    const elapsed = Date.now() - start;
    console.log(`US-006/AK-6 hanging network, start to list: ${elapsed} ms`);
    expect(elapsed).toBeLessThanOrEqual(LIST_BUDGET_MS);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('US-006/AK-7: a changed server catalog is saved in the background, the running session stays unchanged, the next start shows it', async ({
    page,
    appServer,
  }) => {
    const first = await prime(page);
    expect(first.text).not.toBe(derivedText);
    appServer.setCatalog({ body: derivedText });
    const before = appServer.requests(catalogPath);
    await page.reload();
    // start from the store: old state first
    await expectList(page, all);
    await elementSelect(page).selectOption('Mn');
    const filtered = all.filter((m) => m.composition.some((e) => e.element === 'Mn'));
    await expectList(page, filtered);
    const maxScroll = await page.evaluate(
      () => document.scrollingElement!.scrollHeight - window.innerHeight,
    );
    expect(maxScroll).toBeGreaterThan(0);
    await page.evaluate(() => window.scrollTo(0, document.scrollingElement!.scrollHeight));
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    // Scroll position as the user sees it (window.scrollY is not comparable: a notice appearing above the
    // viewport is compensated by scroll anchoring / useScrollCompensation, which changes scrollY).
    const anchorTop = () =>
      page.evaluate(() => {
        const first = [...document.querySelectorAll('main a[href^="#/material/"]')].find(
          (a) => a.getBoundingClientRect().bottom > 0,
        );
        return Math.round(first?.getBoundingClientRect().top ?? NaN);
      });
    const anchorBefore = await anchorTop();

    // the new state arrives in the store ...
    await expect
      .poll(async () => (await readStored(page))?.text, { timeout: CHECK_SETTLE_MS })
      .toBe(derivedText);
    expect(appServer.requests(catalogPath)).toBe(before + 1);
    // ... and nothing changes in the session
    await expectList(page, filtered);
    expect(await elementSelect(page).inputValue()).toBe('Mn');
    expect(await anchorTop()).toBe(anchorBefore);
    await expect(page.getByRole('alert')).toHaveCount(0);

    // next start: new state (one material less)
    await page.reload();
    await expectList(
      page,
      all.filter((m) => m.id !== victim.id),
    );
  });

  const failures: [string, string, (s: AppServer) => void][] = [
    ['US-006/AK-8', 'network abort midway', (s) => s.setCatalog('abort-midway')],
    ['US-006/AK-8', 'HTTP 500', (s) => s.setCatalog({ status: 500 })],
    ['US-006/AK-8', 'format error', (s) => s.setCatalog({ body: '{"nope":' })],
    [
      'US-006/AK-8',
      'unknown schema major version',
      (s) => s.setCatalog({ body: JSON.stringify({ ...full, schemaVersion: '2.0.0' }, null, 2) }),
    ],
    [
      'US-006/AK-8, US-015/AK-7',
      'invalid catalog (unknown group reference) never replaces the stored state',
      (s) =>
        s.setCatalog({
          body: readFileSync(
            resolve(process.cwd(), 'src/test/fixtures/invalid-rule-ref-group.json'),
            'utf8',
          ),
        }),
    ],
  ];
  for (const [tags, label, apply] of failures) {
    test(`${tags}: ${label}: stored state stays intact, no message, offline start shows the old state`, async ({
      page,
      appServer,
    }) => {
      const first = await prime(page);
      apply(appServer);
      const before = appServer.requests(catalogPath);
      await page.reload();
      await expectList(page, all);
      await expectCheckDone(page, appServer, before);
      await expect(page.getByRole('alert')).toHaveCount(0);
      await expectList(page, all);
      expect(await readStored(page)).toEqual(first); // same text and same savedAt: never written

      appServer.setNetwork('down');
      await page.reload();
      await expectList(page, all);
      await expect(page.getByRole('alert')).toHaveCount(0);
    });
  }

  test('US-006/AK-9: same content on the server: nothing is saved again and nothing is shown', async ({
    page,
    appServer,
  }) => {
    const first = await prime(page);
    const before = appServer.requests(catalogPath);
    await page.reload();
    await expectList(page, all);
    await expectCheckDone(page, appServer, before);
    expect(await readStored(page)).toEqual(first); // savedAt unchanged
    await expect(page.getByRole('alert')).toHaveCount(0);
    // Notice regions stay present but empty (US-008); nothing is announced or offered.
    const notices = readJson<{ catalogUpdate: { text: string }; appUpdate: { text: string } }>(
      'src/i18n/locales/de/updates.json',
    );
    await expect(page.getByText(notices.catalogUpdate.text, { exact: true })).toHaveCount(0);
    await expect(page.getByText(notices.appUpdate.text, { exact: true })).toHaveCount(0);
    for (const region of await page.getByRole('status').all()) {
      await expect(region).toHaveText('');
    }
    await expect(page.getByTestId('offline-hint')).toHaveText('');
    await expect(page.getByTestId('check-result')).toHaveText('');
    await expectList(page, all);
  });

  for (const how of ['throws', 'hangs'] as const) {
    test(`US-006/AK-10: IndexedDB open ${how}: catalog comes from the server as in release 1, no message`, async ({
      page,
      appServer,
    }) => {
      await page.addInitScript((mode) => {
        IDBFactory.prototype.open = function () {
          if (mode === 'throws') throw new DOMException('storage blocked', 'SecurityError');
          return {} as IDBOpenDBRequest; // never fires any event
        };
      }, how);
      const start = Date.now();
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await expect(links(page)).toHaveCount(total, { timeout: LIST_BUDGET_MS });
      console.log(`US-006/AK-10 open ${how}: ${Date.now() - start} ms`);
      await expect(page.getByRole('alert')).toHaveCount(0);
      const first = appServer.requests(catalogPath);
      expect(first).toBeGreaterThan(0);
      await page.reload();
      await expect(links(page)).toHaveCount(total, { timeout: LIST_BUDGET_MS });
      expect(appServer.requests(catalogPath)).toBeGreaterThan(first);
      await expect(page.getByRole('alert')).toHaveCount(0);
    });
  }

  const corrupt: [string, string][] = [
    ['unparsable text', '{'],
    ['unknown schema major version', JSON.stringify({ ...full, schemaVersion: '2.0.0' })],
  ];
  for (const [label, text] of corrupt) {
    test(`US-006/AK-11: stored ${label}, with network: discarded, catalog loaded from the server and stored`, async ({
      page,
      appServer,
    }) => {
      await prime(page);
      await writeStored(page, text);
      const before = appServer.requests(catalogPath);
      await page.reload();
      await expectList(page, all);
      await expect(page.getByRole('alert')).toHaveCount(0);
      expect(appServer.requests(catalogPath)).toBeGreaterThan(before);
      await expect.poll(async () => (await readStored(page))?.text).toBe(deliveredText);
    });

    test(`US-006/AK-11: stored ${label}, without network: discarded, error with retry as in AK-5`, async ({
      page,
      appServer,
    }) => {
      await prime(page);
      await writeStored(page, text);
      appServer.setNetwork('down');
      await page.reload();
      await expect(page.getByRole('alert')).toContainText(de.status.error.title, {
        timeout: ERROR_BUDGET_MS,
      });
      await expect(page.getByRole('button', { name: de.status.error.retry })).toBeVisible();
      await expect(links(page)).toHaveCount(0);
      await expect.poll(() => readStored(page)).toBeNull();
    });
  }

  test('US-006/AK-12: the stored catalog is at most the delivered file; caches hold only delivered files, no data files', async ({
    page,
  }) => {
    const stored = await prime(page);
    const distDir = resolve(process.cwd(), 'dist');
    expect(Buffer.byteLength(stored.text)).toBeLessThanOrEqual(
      Buffer.byteLength(readFileSync(join(distDir, 'data', 'catalog.json'), 'utf8')),
    );
    const keys = await page.evaluate(async () => {
      const urls: string[] = [];
      for (const name of await caches.keys()) {
        for (const r of await (await caches.open(name)).keys()) urls.push(new URL(r.url).pathname);
      }
      return urls;
    });
    expect(keys.length).toBeGreaterThan(0);
    for (const path of keys) {
      expect(path, 'no catalog or data file in the cache').not.toContain('/data/');
      const file = path === '/' ? 'index.html' : path.replace(/^\//, '');
      expect(existsSync(join(distDir, file)), `${path} is a delivered file`).toBe(true);
    }
  });
});
