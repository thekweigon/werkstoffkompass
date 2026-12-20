import type { Page } from '@playwright/test';
import { expectNoA11yViolations } from './support/a11y';
import { expect, test, type AppServer } from './support/app-server';
import {
  LANGS,
  announcements,
  checkResult,
  comeOnline,
  dateLine,
  expectedCatalogLine,
  installClockSkew,
  markSession,
  norm,
  offlineHint,
  readJson,
  readText,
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

// Task US-007/T2: offline acceptance tests of the status line (AK-3, AK-4, AK-5 and the hint in AK-7/AK-8).
// The network is controlled by the test server (e2e/support/app-server.ts), never by the browser (guard G15).
// "Offline" means: the last check failed at the connection (US-007 notes); the browser flag is not used.
test.use({ serviceWorkers: 'allow', locale: 'de-DE' });

/** NFR-10: the hint must be there when a hanging connection has timed out (US-007/AK-3: "Zeitlimit"). */
const TIMEOUT_BUDGET_MS = 10000;
/** Test-only: how long a check may take until the server has seen it. */
const CHECK_SETTLE_MS = 5000;

type Catalog = { catalogVersion: string; materials: { id: string }[] };
const delivered = readJson<Catalog>('public/data/catalog.json');
const total = delivered.materials.length;
const catalogPath = '/data/catalog.json';
const invalidText = readText('src/test/fixtures/invalid-rule-min-le-max.json');

const listLinks = (page: Page) => page.locator('main a[href^="#/material/"]');
const hintText = async (page: Page) => norm(await offlineHint(page).textContent());
const searchBox = (page: Page, lang: Lang = 'de') =>
  page.getByLabel(texts(lang).search.term.label as unknown as string, { exact: true });

/** Online first visit: list shown, service worker in control, catalog stored (state "gespeicherter Stand"). */
async function prime(page: Page): Promise<void> {
  await installClockSkew(page);
  await page.goto('/');
  await expect(listLinks(page)).toHaveCount(total);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<boolean>((done) => {
            const open = indexedDB.open('werkstoffkompass', 1);
            open.onupgradeneeded = () => open.result.createObjectStore('catalog');
            open.onerror = () => done(false);
            open.onsuccess = () => {
              const db = open.result;
              const get = db.transaction('catalog').objectStore('catalog').get('current');
              get.onsuccess = () => {
                db.close();
                done(get.result != null);
              };
              get.onerror = () => done(false);
            };
          }),
      ),
    )
    .toBe(true);
}

/** The background check of a start from the store is finished (the server saw it, the page is idle). */
async function expectCheckDone(page: Page, appServer: AppServer, before: number) {
  await expect
    .poll(() => appServer.requests(catalogPath), { timeout: CHECK_SETTLE_MS })
    .toBe(before + 1);
  await page.waitForLoadState('networkidle');
}

/** Stored catalog, no network, fresh start: the state of the offline hint (US-007/AK-3). */
async function startOffline(page: Page, appServer: AppServer): Promise<void> {
  await prime(page);
  appServer.setNetwork('down');
  await page.reload();
  await expect(listLinks(page)).toHaveCount(total);
  // the start check has failed (otherwise a later trigger would be swallowed by the check still running)
  await expect(offlineHint(page)).not.toBeEmpty();
}

test.describe('US-007 offline hint', () => {
  for (const lang of LANGS) {
    test(`US-007/AK-3: last check failed at the connection: hint "Offline" and date line, operation unchanged (${lang})`, async ({
      page,
      appServer,
    }) => {
      await prime(page);
      appServer.setNetwork('down');
      await page.reload();
      await expect(listLinks(page)).toHaveCount(total);
      if (lang !== 'de') await selectLanguage(page, lang);
      await expect(offlineHint(page)).toHaveText(
        new RegExp(
          norm(texts(lang).offline.offlineHint)
            .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            .replace(/ /g, '[\\s\\u00a0\\u202f]'),
        ),
      );
      expect(await hintText(page)).toBe(norm(texts(lang).offline.offlineHint));
      // the date line stays ("zusätzlich")
      expect(await textOf(dateLine(page))).toBe(
        expectedCatalogLine(lang, delivered.catalogVersion),
      );
      // operation unchanged: search works and a detail view opens; no error, nothing disabled
      await expect(page.getByRole('alert')).toHaveCount(0);
      const first = delivered.materials[0]!;
      await searchBox(page, lang).fill(first.id);
      await expect(listLinks(page).first()).toBeVisible();
      await listLinks(page).first().click();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    });
  }

  test('US-007/AK-3: a hanging connection (time limit) also leads to the hint', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    appServer.setCatalog('hang');
    const start = Date.now();
    await page.reload();
    await expect(listLinks(page)).toHaveCount(total);
    await expect(offlineHint(page)).toHaveText(
      new RegExp(norm(texts('de').offline.offlineHint).split(' ')[0]!),
      { timeout: TIMEOUT_BUDGET_MS },
    );
    expect(Date.now() - start).toBeLessThanOrEqual(TIMEOUT_BUDGET_MS);
  });

  test('US-007/AK-3: the hint also appears in a running session when a check fails at the connection', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    await expect(offlineHint(page)).toBeEmpty();
    await markSession(page);
    const before = await sessionState(page);
    appServer.setNetwork('down');
    await resume(page);
    await expect(offlineHint(page)).toHaveText(
      new RegExp(norm(texts('de').offline.offlineHint).split(' ')[0]!),
    );
    expect(await sessionState(page)).toEqual(before);
  });

  test('US-007/AK-3: an invalid catalog from the server is not a connection failure: no offline hint', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    appServer.setCatalog({ body: invalidText });
    const before = appServer.requests(catalogPath);
    await page.reload();
    await expectCheckDone(page, appServer, before);
    await expect(listLinks(page)).toHaveCount(total);
    await expect(offlineHint(page)).toBeEmpty();
  });

  test('US-007/AK-4: connection back and the check succeeds (online event): hint gone without reload', async ({
    page,
    appServer,
  }) => {
    await startOffline(page, appServer);
    await expect(offlineHint(page)).not.toBeEmpty();
    await markSession(page);
    const before = await sessionState(page);
    appServer.setNetwork('up');
    await comeOnline(page);
    await expect(offlineHint(page)).toBeEmpty();
    expect(await sessionState(page)).toEqual(before);
    // the date line stays
    expect(await textOf(dateLine(page))).toBe(expectedCatalogLine('de', delivered.catalogVersion));
  });

  test('US-007/AK-4: returning to the foreground (visibilitychange, as on iOS) with a network removes the hint', async ({
    page,
    appServer,
  }) => {
    await startOffline(page, appServer);
    await expect(offlineHint(page)).not.toBeEmpty();
    await markSession(page);
    const before = await sessionState(page);
    appServer.setNetwork('up');
    await resume(page);
    await expect(offlineHint(page)).toBeEmpty();
    expect(await sessionState(page)).toEqual(before);
  });

  test('US-007/AK-4: a renewed manual check with network removes the hint', async ({
    page,
    appServer,
  }) => {
    await startOffline(page, appServer);
    await expect(offlineHint(page)).not.toBeEmpty();
    appServer.setNetwork('up');
    await page.getByRole('button', { name: texts('de').updates.check.action }).click();
    await expect(checkResult(page)).toHaveText(texts('de').updates.check.current);
    await expect(offlineHint(page)).toBeEmpty();
  });

  test('US-007/AK-4: while the connection is still down a renewed check keeps the hint', async ({
    page,
    appServer,
  }) => {
    await startOffline(page, appServer);
    await expect(offlineHint(page)).not.toBeEmpty();
    await resume(page);
    await expect(page.getByRole('alert')).toHaveCount(0);
    expect(await hintText(page)).toBe(norm(texts('de').offline.offlineHint));
  });

  test('US-007/AK-5: successful check on start: no offline hint', async ({ page, appServer }) => {
    await prime(page);
    const before = appServer.requests(catalogPath);
    await page.reload();
    await expect(listLinks(page)).toHaveCount(total);
    await expectCheckDone(page, appServer, before);
    await expect(offlineHint(page)).toBeEmpty();
    for (const lang of LANGS) {
      await expect(page.getByText(texts(lang).offline.offlineHint)).toHaveCount(0);
    }
  });

  test('US-007/AK-5: after a failed check the next successful one leaves no hint (no stale state)', async ({
    page,
    appServer,
  }) => {
    await startOffline(page, appServer);
    appServer.setNetwork('up');
    await comeOnline(page);
    await expect(offlineHint(page)).toBeEmpty();
    // a later successful check keeps it empty
    await resume(page);
    await expect(offlineHint(page)).toBeEmpty();
  });
});

test.describe('US-007 offline hint: live region and focus', () => {
  test('US-007/AK-7: the region is always present and polite; the same element carries every change', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    const hint = offlineHint(page);
    await expect(hint).toHaveCount(1);
    await expect(hint).toHaveAttribute('aria-live', 'polite');
    const handle = await hint.elementHandle();
    appServer.setNetwork('down');
    await resume(page);
    await expect(hint).not.toBeEmpty();
    await expect(hint).toHaveAttribute('aria-live', 'polite');
    expect(await handle!.evaluate((el) => el.isConnected)).toBe(true);
    appServer.setNetwork('up');
    await comeOnline(page);
    await expect(hint).toBeEmpty();
    expect(await handle!.evaluate((el) => el.isConnected)).toBe(true);
  });

  test('US-007/AK-7: appearing offline is announced exactly once by the polite region, focus does not move', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    await searchBox(page).focus();
    await startAnnouncementLog(page);
    appServer.setNetwork('down');
    await resume(page);
    await expect(offlineHint(page)).not.toBeEmpty();
    const spoken = await statusAnnouncements(page);
    expect(spoken).toEqual([
      { region: 'offline-hint', text: norm(texts('de').offline.offlineHint), live: 'polite' },
    ]);
    await expect(searchBox(page)).toBeFocused();
  });

  test('US-007/AK-7: the hint going away is not spoken as new text and does not move focus', async ({
    page,
    appServer,
  }) => {
    await startOffline(page, appServer);
    await searchBox(page).focus();
    await startAnnouncementLog(page);
    appServer.setNetwork('up');
    await comeOnline(page);
    await expect(offlineHint(page)).toBeEmpty();
    expect(await announcements(page)).toEqual([]);
    await expect(searchBox(page)).toBeFocused();
  });

  for (const lang of LANGS) {
    for (const colorScheme of ['light', 'dark'] as const) {
      test(`US-007/AK-7: no WCAG 2.2 AA violation (contrast >= 4.5:1) with the offline hint (${lang}, ${colorScheme})`, async ({
        page,
        appServer,
      }) => {
        await page.emulateMedia({ colorScheme });
        await startOffline(page, appServer);
        if (lang !== 'de') await selectLanguage(page, lang);
        await expect(offlineHint(page)).not.toBeEmpty();
        await expectNoA11yViolations(page);
      });
    }
  }
});

test.describe('US-007 offline hint: small screens and large text', () => {
  for (const width of [320, 375, 430]) {
    for (const lang of LANGS) {
      test(`US-007/AK-8: ${width} px, text 200 %, hint visible: no horizontal scrolling, targets >= 44 px (${lang})`, async ({
        page,
        appServer,
      }) => {
        await page.setViewportSize({ width, height: 700 });
        await startOffline(page, appServer);
        if (lang !== 'de') await selectLanguage(page, lang);
        await forceWideFont(page, 200);
        await expect(offlineHint(page)).not.toBeEmpty();
        await expect(offlineHint(page)).toBeVisible();
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
        const box = (await offlineHint(page).boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
        await expectTouchTargets(page);
      });
    }
  }
});
