import type { Page } from '@playwright/test';
import { expectNoA11yViolations } from './support/a11y';
import { expect, test, type AppServer } from './support/app-server';
import {
  LANGS,
  checkResult,
  installClockSkew,
  markSession,
  norm,
  offlineHint,
  readText,
  resume,
  selectLanguage,
  startAnnouncementLog,
  statusAnnouncements,
  texts,
  type Lang,
} from './support/status';
import { expectTouchTargets } from './support/touch-targets';
import { forceWideFont, horizontalOverflow } from './support/wide-font';

// Task US-020/T3b: acceptance tests for "sign-in needed" (expired access protection, ADR-0012).
// The access protection, the catalog and the network are controlled by the test server
// (e2e/support/app-server.ts: setAccess, expireSessions, setCatalog, setNetwork), never by the browser (guard G15).
// Expectations derive from the locale files and the delivered catalog; the login page is a page of the test server.
test.use({ serviceWorkers: 'allow', locale: 'de-DE' });

// Central time limits (requirements, not waits).
/** NFR-10 / US-020/AK-1, AK-4: the check ends and the hint is there within 10 s. */
const CHECK_BUDGET_MS = 10000;
/** Test-only: how long a background check or an update check may take until the page shows its result. */
const SETTLE_MS = 8000;

type Material = {
  id: string;
  number: string;
  name: string;
  composition: { element: string }[];
};
type Catalog = { catalogVersion: string; materials: Material[]; [key: string]: unknown };
const deliveredText = readText('public/data/catalog.json');
const delivered = JSON.parse(deliveredText) as Catalog;
const all = delivered.materials;
const total = all.length;
const catalogPath = '/data/catalog.json';
const loginPath = '/__access/login';
const callbackPath = '/cdn-cgi/access/authorized';
const invalidText = readText('src/test/fixtures/invalid-rule-min-le-max.json');
const htmlPage =
  '<!doctype html><html><head><title>Sign in</title></head><body>Sign in</body></html>';

const bumpDay = (iso: string): string =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const first = all[0]!;
/** A changed catalog state (one material less, newer date) for AK-6. */
const changedText = JSON.stringify(
  {
    ...delivered,
    catalogVersion: bumpDay(delivered.catalogVersion),
    materials: all.filter((m) => m.id !== all[all.length - 1]!.id),
  },
  null,
  2,
);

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
const button = (page: Page, name: string) => page.getByRole('button', { name });
const loginLink = (page: Page, lang: Lang = 'de') =>
  page.getByRole('link', { name: texts(lang).status.auth.action, exact: true });
const notice = (page: Page, text: string) => page.getByRole('status').filter({ hasText: text });
const spokenTexts = async (page: Page) =>
  (await statusAnnouncements(page)).map((a) => ({ ...a, text: norm(a.text) }));
const authHintText = (lang: Lang = 'de') => norm(texts(lang).offline.authHint);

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
const deleteStored = (page: Page): Promise<void> =>
  page.evaluate(
    () =>
      new Promise<void>((done, reject) => {
        const req = indexedDB.deleteDatabase('werkstoffkompass');
        req.onsuccess = () => done();
        req.onerror = () => reject(req.error);
        // blocked: the app closes its connection after each operation; success follows.
      }),
  );

/** Online first visit: list shown, service worker in control, catalog stored; clock skew installed. */
async function prime(page: Page): Promise<void> {
  await installClockSkew(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(listLinks(page)).toHaveCount(total);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expect.poll(() => readStored(page)).not.toBeNull();
}

/** The access expired during the session; the app returns to the foreground and checks (AK-1). */
async function sessionExpires(page: Page, appServer: AppServer): Promise<number> {
  appServer.setAccess('on');
  const start = Date.now();
  await resume(page);
  await expect(offlineHint(page)).toHaveText(authHintText(), { timeout: CHECK_BUDGET_MS });
  return Date.now() - start;
}

/** Stored catalog, access expired, app freshly opened: the status line shows the hint without a stored-state change. */
async function showAuthStatusLine(page: Page, appServer: AppServer, lang: Lang) {
  await prime(page);
  if (lang !== 'de') await selectLanguage(page, lang);
  appServer.setAccess('on');
  await resume(page);
  await expect(offlineHint(page)).toHaveText(authHintText(lang), { timeout: CHECK_BUDGET_MS });
  await expect(loginLink(page, lang)).toBeVisible();
}

/** No stored catalog, access expired: first start shows the sign-in message (AK-4). */
async function showAuthFirstStart(page: Page, appServer: AppServer, lang: Lang) {
  await prime(page);
  await deleteStored(page);
  appServer.setAccess('on');
  await page.goto('about:blank');
  await page.goto('/');
  await expect(page.getByText(texts('de').status.auth.title, { exact: true })).toBeVisible({
    timeout: CHECK_BUDGET_MS,
  });
  if (lang !== 'de') await selectLanguage(page, lang);
  await expect(page.getByText(texts(lang).status.auth.title, { exact: true })).toBeVisible();
  await expect(loginLink(page, lang)).toBeVisible();
}

/** The expired-session situations from which "Anmelden" is offered (AK-1, AK-2, AK-4). */
type Origin = {
  name: string;
  start: (page: Page, appServer: AppServer) => Promise<void>;
};
const origins: Origin[] = [
  {
    name: 'redirect (AK-1)',
    start: async (page, s) => {
      await prime(page);
      await sessionExpires(page, s);
    },
  },
  {
    name: '401 (AK-2)',
    start: async (page, s) => {
      await prime(page);
      // a valid session first (callback of the test server in the browser context), then the catalog answers 401
      s.setAccess('on');
      await page.context().request.get(`${new URL(s.url).origin}${callbackPath}?redirect_url=%2F`);
      s.setCatalog({ status: 401 });
      await resume(page);
      await expect(offlineHint(page)).toHaveText(authHintText(), { timeout: CHECK_BUDGET_MS });
      // the session expires and the server is healthy again: "Anmelden" can lead to the login page
      s.expireSessions();
      s.setCatalog('dist');
    },
  },
  {
    name: 'no stored catalog (AK-4)',
    start: async (page, s) => {
      await prime(page);
      await deleteStored(page);
      s.setAccess('on');
      await page.goto('about:blank');
      await page.goto('/');
      await expect(page.getByText(texts('de').status.auth.title, { exact: true })).toBeVisible({
        timeout: CHECK_BUDGET_MS,
      });
    },
  },
];

/** "Anmelden" leads to the login page of the access protection on the foreign origin (AK-5, first leg). */
async function openLoginPage(page: Page, appServer: AppServer, lang: Lang = 'de') {
  const loginRequests = appServer.requests(loginPath);
  await loginLink(page, lang).click();
  // the network was asked (the shell was not served from the cache): the page of the foreign origin is shown
  await page.waitForURL((u) => u.origin === appServer.accessOrigin, { timeout: SETTLE_MS });
  expect(new URL(page.url()).pathname).toBe(loginPath);
  expect(appServer.requests(loginPath)).toBeGreaterThan(loginRequests);
}

/** Follows "Anmelden" through the foreign login page and the callback; ends back in the app (AK-5). */
async function signIn(page: Page, appServer: AppServer, lang: Lang = 'de') {
  const loginsBefore = appServer.accessLogins();
  await openLoginPage(page, appServer, lang);
  await page.getByRole('link', { name: 'Test login' }).click();
  // the callback of the access protection must reach the server (it sets the session cookie)
  await expect
    .poll(() => appServer.accessLogins(), {
      message: 'callback reached the server (not answered by the service worker)',
      timeout: SETTLE_MS,
    })
    .toBe(loginsBefore + 1);
  await page.waitForURL(
    (u) => u.origin === new URL(appServer.url).origin && !u.pathname.startsWith('/cdn-cgi/'),
    { timeout: SETTLE_MS },
  );
}

// ---------------------------------------------------------------------------------------------------------------

test.describe('US-020 test server (self-test of the access protection)', () => {
  test('US-020/AK-5: self-test: without cookie 302 to the foreign origin, callback sets the cookie, with cookie 200', async ({
    appServer,
    request,
  }) => {
    const app = new URL(appServer.url).origin;
    expect(appServer.accessOrigin).not.toBe(app);
    // default: off
    expect((await request.get(`${app}/`, { maxRedirects: 0 })).status()).toBe(200);
    appServer.setAccess('on');
    const denied = await request.get(`${app}${catalogPath}?x=1`, { maxRedirects: 0 });
    expect(denied.status()).toBe(302);
    const location = new URL(denied.headers()['location']!);
    expect(location.origin).toBe(appServer.accessOrigin);
    expect(location.pathname).toBe(loginPath);
    expect(location.searchParams.get('redirect_url')).toBe(`${catalogPath}?x=1`);
    // the login page of the foreign origin is reachable and links back to the callback on the app origin
    const page = await request.get(location.href, { maxRedirects: 0 });
    expect(page.status()).toBe(200);
    expect(page.headers()['content-type']).toContain('text/html');
    expect(await page.text()).toContain(`${app}${callbackPath}`);
    // callback: cookie and redirect to the target
    expect(appServer.accessLogins()).toBe(0);
    const cb = await request.get(
      `${app}${callbackPath}?redirect_url=${encodeURIComponent('/?login')}`,
      { maxRedirects: 0 },
    );
    expect(cb.status()).toBe(302);
    expect(cb.headers()['location']).toBe('/?login');
    const cookie = cb.headers()['set-cookie']!.split(';')[0]!;
    expect(cookie).toMatch(/^wk_test_access=.+/);
    expect(appServer.accessLogins()).toBe(1);
    // with the cookie: 200; without or after expiry: 302 again
    expect((await request.get(`${app}/`, { maxRedirects: 0, headers: { cookie } })).status()).toBe(
      200,
    );
    appServer.expireSessions();
    expect((await request.get(`${app}/`, { maxRedirects: 0, headers: { cookie } })).status()).toBe(
      302,
    );
    appServer.setAccess('off');
    expect((await request.get(`${app}/`, { maxRedirects: 0 })).status()).toBe(200);
  });

  test('US-020/AK-5: self-test: only relative redirect targets are valid (foreign origin gives 400, no cookie)', async ({
    appServer,
    request,
  }) => {
    const app = new URL(appServer.url).origin;
    for (const bad of [
      'http://evil.example/',
      '//evil.example/',
      '/\\evil.example',
      'evil',
      '/a\tb',
      '/a\u0000b',
      '/a\u001fb',
      '/a\u007fb',
    ]) {
      const res = await request.get(
        `${app}${callbackPath}?redirect_url=${encodeURIComponent(bad)}`,
        { maxRedirects: 0 },
      );
      expect(res.status(), bad).toBe(400);
      expect(res.headers()['set-cookie']).toBeUndefined();
    }
    expect(appServer.accessLogins()).toBe(0);
  });

  test('US-020/AK-2: self-test: catalog modes behind the protection (401, HTML 200) and the protection wins', async ({
    appServer,
    request,
  }) => {
    const app = new URL(appServer.url).origin;
    appServer.setCatalog({ body: htmlPage, contentType: 'text/html; charset=utf-8' });
    const html = await request.get(`${app}${catalogPath}`, { maxRedirects: 0 });
    expect(html.status()).toBe(200);
    expect(html.headers()['content-type']).toBe('text/html; charset=utf-8');
    appServer.setCatalog({ status: 401 });
    expect((await request.get(`${app}${catalogPath}`, { maxRedirects: 0 })).status()).toBe(401);
    appServer.setAccess('on');
    expect((await request.get(`${app}${catalogPath}`, { maxRedirects: 0 })).status()).toBe(302);
  });
});

// ---------------------------------------------------------------------------------------------------------------

test.describe('US-020 hint instead of "Offline" (AK-1, AK-2, AK-3)', () => {
  test('US-020/AK-1: redirect in the background check: hint "Anmeldung nötig" with "Anmelden", not "Offline", within 10 s, polite, focus unchanged, announced once', async ({
    page,
    appServer,
  }) => {
    const u = texts('de');
    await prime(page);
    await searchBox(page).focus();
    await startAnnouncementLog(page);
    const before = appServer.requests(catalogPath);
    const elapsed = await sessionExpires(page, appServer);
    console.log(`US-020/AK-1 background check: hint after ${elapsed} ms`);
    expect(elapsed).toBeLessThanOrEqual(CHECK_BUDGET_MS);
    expect(appServer.requests(catalogPath)).toBeGreaterThan(before);
    await expect(loginLink(page)).toBeVisible();
    await expect(offlineHint(page)).toHaveAttribute('aria-live', 'polite');
    // not "Offline" and not "Keine Verbindung"
    await expect(page.getByText(u.offline.offlineHint, { exact: false })).toHaveCount(0);
    await expect(page.getByText(u.updates.check.offline, { exact: true })).toHaveCount(0);
    await expect(checkResult(page)).toBeEmpty();
    // the link sits outside the live region; focus stays where it was
    expect(await offlineHint(page).locator('a').count()).toBe(0);
    await expect(searchBox(page)).toBeFocused();
    // announced politely and once
    const spoken = await spokenTexts(page);
    expect(spoken.map((a) => a.text)).toEqual([authHintText()]);
    expect(spoken[0]!.live).toBe('polite');
  });

  test('US-020/AK-1: manual check "Auf Aktualisierung prüfen": result "Anmeldung nötig" with "Anmelden" within 10 s, no retry, announced once', async ({
    page,
    appServer,
  }) => {
    const u = texts('de').updates;
    await prime(page);
    await startAnnouncementLog(page);
    appServer.setAccess('on');
    const start = Date.now();
    await button(page, u.check.action).click();
    await expect(checkResult(page)).toHaveText(u.check.auth, { timeout: CHECK_BUDGET_MS });
    const elapsed = Date.now() - start;
    console.log(`US-020/AK-1 manual check: result after ${elapsed} ms`);
    expect(elapsed).toBeLessThanOrEqual(CHECK_BUDGET_MS);
    await expect(offlineHint(page)).toHaveText(authHintText());
    await expect(loginLink(page)).toBeVisible();
    await expect(button(page, u.check.retry)).toHaveCount(0);
    await expect(page.getByText(u.check.offline, { exact: true })).toHaveCount(0);
    await expect(page.getByText(u.check.failed, { exact: true })).toHaveCount(0);
    await expect(button(page, u.check.action)).toBeEnabled();
    // one announcement for the trigger (progress text is no result); the hint stays quiet meanwhile
    const spoken = (await spokenTexts(page)).filter((a) => a.text !== norm(u.check.checking));
    expect(spoken.map((a) => a.text)).toEqual([norm(u.check.auth)]);
    await expect(checkResult(page)).toHaveAttribute('aria-live', 'polite');
    await expect(offlineHint(page)).toHaveAttribute('aria-live', 'off');
  });

  const cases: { name: string; setup: (s: AppServer) => void }[] = [
    { name: '401', setup: (s) => s.setCatalog({ status: 401 }) },
    { name: '403', setup: (s) => s.setCatalog({ status: 403 }) },
    {
      name: 'HTML page with status 200 (text/html; charset=utf-8)',
      setup: (s) => s.setCatalog({ body: htmlPage, contentType: 'text/html; charset=utf-8' }),
    },
    {
      name: 'HTML page with status 200 (text/html)',
      setup: (s) => s.setCatalog({ body: htmlPage, contentType: 'text/html' }),
    },
  ];
  for (const c of cases) {
    test(`US-020/AK-2: ${c.name} on the catalog request: "Anmeldung nötig" with "Anmelden", not "Fehler beim Aktualisieren"`, async ({
      page,
      appServer,
    }) => {
      const u = texts('de').updates;
      await prime(page);
      c.setup(appServer);
      await button(page, u.check.action).click();
      await expect(checkResult(page)).toHaveText(u.check.auth, { timeout: CHECK_BUDGET_MS });
      await expect(loginLink(page)).toBeVisible();
      await expect(offlineHint(page)).toHaveText(authHintText());
      await expect(page.getByText(u.check.failed, { exact: true })).toHaveCount(0);
      await expect(button(page, u.check.retry)).toHaveCount(0);
    });

    test(`US-020/AK-2: ${c.name} in the background check: hint "Anmeldung nötig" with "Anmelden"`, async ({
      page,
      appServer,
    }) => {
      await prime(page);
      c.setup(appServer);
      await resume(page);
      await expect(offlineHint(page)).toHaveText(authHintText(), { timeout: CHECK_BUDGET_MS });
      await expect(loginLink(page)).toBeVisible();
    });
  }

  for (const [name, setup] of [
    ['invalid catalog JSON', (s: AppServer) => s.setCatalog({ body: invalidText })],
    ['status 500', (s: AppServer) => s.setCatalog({ status: 500 })],
  ] as const) {
    test(`US-020/AK-2: ${name} stays "Fehler beim Aktualisieren" (no sign-in hint)`, async ({
      page,
      appServer,
    }) => {
      const u = texts('de').updates;
      await prime(page);
      setup(appServer);
      await button(page, u.check.action).click();
      await expect(checkResult(page)).toHaveText(u.check.failed, { timeout: CHECK_BUDGET_MS });
      await expect(button(page, u.check.retry)).toBeVisible();
      await expect(loginLink(page)).toHaveCount(0);
      await expect(page.getByText(authHintText(), { exact: true })).toHaveCount(0);
    });
  }

  for (const o of origins.slice(0, 2)) {
    test(`US-020/AK-3: ${o.name}: stored state unchanged; list, search, filter and detail stay usable`, async ({
      page,
      appServer,
    }) => {
      await prime(page);
      const stored = await readStored(page);
      const shown = await hrefs(page);
      await o.start(page, appServer);
      // the same checks for every kind of answer
      expect((await readStored(page))?.text).toBe(stored!.text);
      expect(await hrefs(page)).toEqual(shown);
      await searchBox(page).fill(first.number);
      await expect(page.locator(`main a[href="${hrefOf(first)}"]`)).toBeVisible();
      await searchBox(page).fill('');
      await expect(listLinks(page)).toHaveCount(total);
      const element = first.composition[0]!.element;
      await elementSelect(page).selectOption(element);
      const expectedCount = all.filter((m) =>
        m.composition.some((c) => c.element === element),
      ).length;
      await expect(listLinks(page)).toHaveCount(expectedCount);
      await elementSelect(page).selectOption('');
      await page.locator(`main a[href="${hrefOf(first)}"]`).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(first.name);
      expect((await readStored(page))?.text).toBe(stored!.text);
    });
  }

  test('US-020/AK-3: 403 and HTML 200 also leave the stored state unchanged', async ({
    page,
    appServer,
  }) => {
    const u = texts('de').updates;
    await prime(page);
    const stored = await readStored(page);
    for (const setup of [
      () => appServer.setCatalog({ status: 403 }),
      () => appServer.setCatalog({ body: htmlPage, contentType: 'text/html; charset=utf-8' }),
    ]) {
      setup();
      await button(page, u.check.action).click();
      await expect(checkResult(page)).toHaveText(u.check.auth, { timeout: CHECK_BUDGET_MS });
      expect((await readStored(page))?.text).toBe(stored!.text);
      await expect(listLinks(page)).toHaveCount(total);
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------

test.describe('US-020 first start without a stored catalog (AK-4)', () => {
  test('US-020/AK-4: overview: within 10 s "Anmeldung nötig" with "Anmelden" instead of "Keine Verbindung" with "Erneut versuchen"', async ({
    page,
    appServer,
  }) => {
    const s = texts('de').status;
    await prime(page);
    await deleteStored(page);
    appServer.setAccess('on');
    await page.goto('about:blank');
    const start = Date.now();
    await page.goto('/');
    await expect(page.getByText(s.auth.title, { exact: true })).toBeVisible({
      timeout: CHECK_BUDGET_MS,
    });
    const elapsed = Date.now() - start;
    console.log(`US-020/AK-4 overview: message after ${elapsed} ms`);
    expect(elapsed).toBeLessThanOrEqual(CHECK_BUDGET_MS);
    await expect(page.getByText(s.auth.hint, { exact: true })).toBeVisible();
    await expect(loginLink(page)).toBeVisible();
    await expect(button(page, s.error.retry)).toHaveCount(0);
    await expect(page.getByText(s.error.title)).toHaveCount(0);
    await expect(page.getByText(s.error.network)).toHaveCount(0);
    await expect(listLinks(page)).toHaveCount(0);
  });

  test('US-020/AK-4: direct detail address: the same message with "Anmelden"', async ({
    page,
    appServer,
  }) => {
    const s = texts('de').status;
    await prime(page);
    await deleteStored(page);
    appServer.setAccess('on');
    await page.goto('about:blank');
    const start = Date.now();
    await page.goto(`/${hrefOf(first)}`);
    await expect(page.getByText(s.auth.title, { exact: true })).toBeVisible({
      timeout: CHECK_BUDGET_MS,
    });
    expect(Date.now() - start).toBeLessThanOrEqual(CHECK_BUDGET_MS);
    await expect(loginLink(page)).toBeVisible();
    await expect(button(page, s.error.retry)).toHaveCount(0);
  });

  test('US-020/AK-4: a plain connection error without a stored catalog stays "Keine Verbindung" with "Erneut versuchen" (US-001/AK-5)', async ({
    page,
    appServer,
  }) => {
    const s = texts('de').status;
    await prime(page);
    await deleteStored(page);
    appServer.setNetwork('down');
    await page.goto('about:blank');
    await page.goto('/');
    await expect(button(page, s.error.retry)).toBeVisible({ timeout: CHECK_BUDGET_MS });
    await expect(page.getByText(s.auth.title, { exact: true })).toHaveCount(0);
    await expect(loginLink(page)).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------------------------------------------

test.describe('US-020 "Anmelden" leads to the login page and back (AK-5, AK-6)', () => {
  for (const o of origins) {
    test(`US-020/AK-5: ${o.name}: "Anmelden" leads to the login page of the access protection (network asked, not the cache)`, async ({
      page,
      appServer,
    }) => {
      await o.start(page, appServer);
      await openLoginPage(page, appServer);
      await expect(page.getByRole('link', { name: 'Test login' })).toBeVisible();
    });

    test(`US-020/AK-5: ${o.name}: "Anmelden" shows the login page (network asked), after the login the overview is shown again, marker removed`, async ({
      page,
      appServer,
    }) => {
      await o.start(page, appServer);
      await signIn(page, appServer);
      await expect(listLinks(page)).toHaveCount(total, { timeout: SETTLE_MS });
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(texts('de').overview.title);
      // the marker is gone from the address (a reload starts cache-first again), the app is on the overview
      await expect.poll(() => new URL(page.url()).search).toBe('');
      expect(new URL(page.url()).origin).toBe(new URL(appServer.url).origin);
      await expect(loginLink(page)).toHaveCount(0);
      await expect(page.getByText(authHintText(), { exact: true })).toHaveCount(0);
    });
  }

  test('US-020/AK-5: the login navigation is answered by the network, not from the cache (request on the server, redirect chain ends in the app)', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    await sessionExpires(page, appServer);
    const before = appServer.requests('/');
    await signIn(page, appServer);
    // the navigation ./?login reached the server (twice: denied, then with the session)
    await expect.poll(() => appServer.requests('/')).toBeGreaterThanOrEqual(before + 2);
  });

  test('US-020/AK-6: after the login the app takes over the new catalog state and reports the new app version; the hint is gone', async ({
    page,
    appServer,
  }) => {
    const u = texts('de').updates;
    await prime(page);
    await sessionExpires(page, appServer);
    appServer.setCatalog({ body: changedText });
    appServer.setSwVariant('v2');
    await signIn(page, appServer);
    await expect(listLinks(page)).not.toHaveCount(0);
    await expect(notice(page, u.catalogUpdate.text)).toBeVisible({ timeout: SETTLE_MS });
    await expect(notice(page, u.appUpdate.text)).toBeVisible({ timeout: SETTLE_MS });
    await expect(page.getByText(authHintText(), { exact: true })).toHaveCount(0);
    await expect(loginLink(page)).toHaveCount(0);
    await expect(offlineHint(page)).toBeEmpty();
  });

  test('US-020/AK-6: after the login without news the check says "Katalog ist aktuell" and the hint is gone', async ({
    page,
    appServer,
  }) => {
    const u = texts('de').updates;
    await prime(page);
    await sessionExpires(page, appServer);
    await signIn(page, appServer);
    await expect(listLinks(page)).toHaveCount(total, { timeout: SETTLE_MS });
    await button(page, u.check.action).click();
    await expect(checkResult(page)).toHaveText(u.check.current, { timeout: CHECK_BUDGET_MS });
    await expect(offlineHint(page)).toBeEmpty();
    await expect(loginLink(page)).toHaveCount(0);
  });

  test('US-020/AK-6: the hint also goes away when the session is valid again without the sign-in link (next check)', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    await sessionExpires(page, appServer);
    appServer.setAccess('off');
    await resume(page);
    await expect(offlineHint(page)).toBeEmpty({ timeout: SETTLE_MS });
    await expect(loginLink(page)).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------------------------------------------

test.describe('US-020 no network stays "Offline" (AK-7)', () => {
  test('US-020/AK-7: no network (access protection on): background check shows "Offline", never "Anmeldung nötig"', async ({
    page,
    appServer,
  }) => {
    const u = texts('de');
    await prime(page);
    appServer.setAccess('on');
    appServer.setNetwork('down');
    await resume(page);
    await expect(offlineHint(page)).toHaveText(norm(u.offline.offlineHint), {
      timeout: CHECK_BUDGET_MS,
    });
    await expect(loginLink(page)).toHaveCount(0);
    await expect(page.getByText(u.status.auth.title)).toHaveCount(0);
    await expect(page.getByText(authHintText(), { exact: true })).toHaveCount(0);
  });

  test('US-020/AK-7: no network: manual check says "Keine Verbindung", never "Anmeldung nötig"', async ({
    page,
    appServer,
  }) => {
    const u = texts('de').updates;
    await prime(page);
    appServer.setAccess('on');
    appServer.setNetwork('down');
    await button(page, u.check.action).click();
    await expect(checkResult(page)).toHaveText(u.check.offline, { timeout: CHECK_BUDGET_MS });
    await expect(loginLink(page)).toHaveCount(0);
    await expect(page.getByText(u.check.auth, { exact: true })).toHaveCount(0);
  });

  test('US-020/AK-7: the hint "Anmeldung nötig" gives way to "Offline" when the network is gone at the next check', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    await sessionExpires(page, appServer);
    appServer.setNetwork('down');
    await resume(page);
    await expect(offlineHint(page)).toHaveText(norm(texts('de').offline.offlineHint), {
      timeout: CHECK_BUDGET_MS,
    });
    await expect(loginLink(page)).toHaveCount(0);
  });

  test('US-020/AK-7: a hanging connection (timeout) is "Offline", not "Anmeldung nötig"', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    appServer.setCatalog('hang');
    await resume(page);
    await expect(offlineHint(page)).toHaveText(norm(texts('de').offline.offlineHint), {
      timeout: CHECK_BUDGET_MS,
    });
    await expect(loginLink(page)).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------------------------------------------

test.describe('US-020 language, size, contrast, names (AK-8)', () => {
  for (const lang of LANGS) {
    test(`US-020/AK-8: status line: hint and "Anmelden" exist in ${lang} with the texts of the locale files, named for assistive technology`, async ({
      page,
      appServer,
    }) => {
      await showAuthStatusLine(page, appServer, lang);
      await expect(offlineHint(page)).toHaveText(authHintText(lang));
      const link = loginLink(page, lang);
      await expect(link).toHaveAttribute('href', /\?login$/);
      expect(norm(await link.textContent())).toBe(norm(texts(lang).status.auth.action));
      // nothing of the other language is left over
      const other: Lang = lang === 'de' ? 'fr' : 'de';
      await expect(loginLink(page, other)).toHaveCount(0);
      await expect(page.getByText(authHintText(other), { exact: true })).toHaveCount(0);
    });

    test(`US-020/AK-8: first start: message, sentence and "Anmelden" exist in ${lang}; the alert has a text`, async ({
      page,
      appServer,
    }) => {
      await showAuthFirstStart(page, appServer, lang);
      const s = texts(lang).status.auth;
      await expect(page.getByText(s.hint, { exact: true })).toBeVisible();
      await expect(page.getByRole('alert')).toContainText(s.title);
      await expect(loginLink(page, lang)).toHaveAccessibleName(s.action);
    });

    for (const colorScheme of ['light', 'dark'] as const) {
      test(`US-020/AK-8: no WCAG 2.2 AA violation in the status line (${lang}, ${colorScheme})`, async ({
        page,
        appServer,
      }) => {
        await page.emulateMedia({ colorScheme });
        await showAuthStatusLine(page, appServer, lang);
        await expectNoA11yViolations(page);
      });

      test(`US-020/AK-8: no WCAG 2.2 AA violation at the first start (${lang}, ${colorScheme})`, async ({
        page,
        appServer,
      }) => {
        await page.emulateMedia({ colorScheme });
        await showAuthFirstStart(page, appServer, lang);
        await expectNoA11yViolations(page);
      });
    }

    test(`US-020/AK-8: touch targets >= 44 px (status line and first start, ${lang})`, async ({
      page,
      appServer,
    }) => {
      await showAuthStatusLine(page, appServer, lang);
      await expectTouchTargets(page);
      const box = (await loginLink(page, lang).boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(43.5);
      expect(box.height).toBeGreaterThanOrEqual(43.5);
    });

    test(`US-020/AK-8: first start: "Anmelden" >= 44 x 44 px (${lang})`, async ({
      page,
      appServer,
    }) => {
      await showAuthFirstStart(page, appServer, lang);
      await expectTouchTargets(page);
      const box = (await loginLink(page, lang).boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(43.5);
      expect(box.height).toBeGreaterThanOrEqual(43.5);
    });
  }

  for (const width of [320, 390]) {
    for (const lang of LANGS) {
      test(`US-020/AK-8: ${width} px, text 200 %: no horizontal scrolling, "Anmelden" inside the screen (${lang}, status line)`, async ({
        page,
        appServer,
      }) => {
        await page.setViewportSize({ width, height: 700 });
        await showAuthStatusLine(page, appServer, lang);
        await forceWideFont(page, 200);
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
        await expectTouchTargets(page);
        const box = (await loginLink(page, lang).boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
      });

      test(`US-020/AK-8: ${width} px, text 200 %: no horizontal scrolling at the first start (${lang})`, async ({
        page,
        appServer,
      }) => {
        await page.setViewportSize({ width, height: 700 });
        await showAuthFirstStart(page, appServer, lang);
        await forceWideFont(page, 200);
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
        await expectTouchTargets(page);
        const box = (await loginLink(page, lang).boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
      });
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------

test.describe('US-020 "Anmelden" without network (AK-9)', () => {
  test('US-020/AK-9: the network is gone after the hint: "Anmelden" keeps me in the app, "Offline" shown, stored state usable', async ({
    page,
    appServer,
  }) => {
    const u = texts('de');
    await prime(page);
    const stored = await readStored(page);
    await sessionExpires(page, appServer);
    await markSession(page);
    appServer.setNetwork('down');
    await loginLink(page).click();
    // the navigation ./?login is answered by the worker with the shell: a new document (the marker set before
    // the click is gone) that starts from the stored state
    await page.waitForFunction(
      () => (window as unknown as { __session?: string }).__session === undefined,
    );
    await expect(offlineHint(page)).toHaveText(norm(u.offline.offlineHint), {
      timeout: CHECK_BUDGET_MS,
    });
    // still in the app on the app origin, no browser error page, no login page
    expect(new URL(page.url()).origin).toBe(new URL(appServer.url).origin);
    expect(new URL(page.url()).search).toBe('');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(u.overview.title);
    await expect(listLinks(page)).toHaveCount(total);
    await expect(loginLink(page)).toHaveCount(0);
    await expect(page.getByText(authHintText(), { exact: true })).toHaveCount(0);
    // the stored state is usable
    await searchBox(page).fill(first.number);
    await expect(page.locator(`main a[href="${hrefOf(first)}"]`)).toBeVisible();
    expect((await readStored(page))?.text).toBe(stored!.text);
  });

  test('US-020/AK-9: after "Anmelden" without network the login page was never asked', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    await sessionExpires(page, appServer);
    const loginRequests = appServer.requests(loginPath);
    appServer.setNetwork('down');
    await loginLink(page).click();
    await expect(offlineHint(page)).toHaveText(norm(texts('de').offline.offlineHint), {
      timeout: CHECK_BUDGET_MS,
    });
    expect(appServer.requests(loginPath)).toBe(loginRequests);
    expect(appServer.accessLogins()).toBe(0);
  });
});

// ---------------------------------------------------------------------------------------------------------------

test.describe('US-020 acceptance round 2: aborted sign-in, return without marker, cdn-cgi passthrough', () => {
  test('US-020/AK-5: aborted sign-in (back from the login page without the callback): app usable, hint stays, no session set', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    const stored = await readStored(page);
    await sessionExpires(page, appServer);
    await openLoginPage(page, appServer);
    await page.goto('/');
    await expect(listLinks(page)).toHaveCount(total, { timeout: SETTLE_MS });
    expect(appServer.accessLogins()).toBe(0);
    expect((await readStored(page))?.text).toBe(stored!.text);
    // the next check still reports the expired access, nothing else
    await resume(page);
    await expect(offlineHint(page)).toHaveText(authHintText(), { timeout: CHECK_BUDGET_MS });
    await expect(loginLink(page)).toBeVisible();
    // and the sign-in can be started again
    await openLoginPage(page, appServer);
  });

  test('US-020/AK-5: aborted sign-in via browser back: the app is shown again with its stored state', async ({
    page,
    appServer,
    browserName,
  }) => {
    // F-2 (acceptance round 2), cause found: a test-environment quirk of Playwright WebKit (Linux), not an app error.
    // After a history navigation ("back") from a foreign origin, every IndexedDB transaction in that tab hangs
    // (open succeeds, the transaction never completes), even for a probe outside the app code, a foreign page that
    // is not the login page, an idle app, and after reload or a new navigation in the same tab. A new tab of the
    // same context reads fine. It needs an active service worker; without one, or after a plain navigation
    // instead of "back", it does not occur. The document is a fresh load (no back-forward cache). The app already
    // bounds the read (1 s, src/platform/catalogStore.ts) and shows the sign-in message. To be checked on a real
    // device in handtest H8 (sign-in and back in the home screen app).
    test.fixme(
      browserName === 'webkit',
      'F-2: Playwright WebKit (Linux): IndexedDB transactions hang in the tab after "back" from a foreign origin with an active service worker; no app error; covered by handtest H8',
    );
    await prime(page);
    await sessionExpires(page, appServer);
    await openLoginPage(page, appServer);
    await page.goBack();
    await page.waitForURL((u) => u.origin === new URL(appServer.url).origin, {
      timeout: SETTLE_MS,
    });
    await expect(listLinks(page)).toHaveCount(total, { timeout: SETTLE_MS });
    expect(appServer.accessLogins()).toBe(0);
  });

  test('US-020/AK-6: return from the sign-in without the ?login marker (callback targets "/"): the callback reaches the server, hint is gone after the next check', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    await sessionExpires(page, appServer);
    const before = appServer.accessLogins();
    await page.goto(`${callbackPath}?redirect_url=${encodeURIComponent('/')}`);
    expect(appServer.accessLogins()).toBe(before + 1);
    await expect(listLinks(page)).toHaveCount(total, { timeout: SETTLE_MS });
    expect(new URL(page.url()).pathname).toBe('/');
    await resume(page);
    await expect(offlineHint(page)).toBeEmpty({ timeout: SETTLE_MS });
    await expect(loginLink(page)).toHaveCount(0);
    await expect(page.getByText(authHintText(), { exact: true })).toHaveCount(0);
  });

  test('US-020/AK-5: cdn-cgi navigation is never answered by the service worker, also offline (no app shell, no session)', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    const before = appServer.accessLogins();
    appServer.setNetwork('down');
    // start from a blank page so that a failed navigation cannot leave the app on screen
    await page.goto('about:blank');
    const target = `${callbackPath}?redirect_url=${encodeURIComponent('/')}`;
    const outcome = await page.goto(target).then(
      (r) => ({ ok: true as const, status: r?.status() ?? 0 }),
      () => ({ ok: false as const, status: 0 }),
    );
    // either a browser error or a non-shell answer; never the app (list) from the cache
    expect(appServer.accessLogins()).toBe(before);
    if (outcome.ok) expect(outcome.status).not.toBe(200);
    await expect(listLinks(page)).toHaveCount(0);
  });

  test('US-020/AK-9: the app stays usable offline after a failed cdn-cgi navigation (no broken cache entry)', async ({
    page,
    appServer,
  }) => {
    await prime(page);
    appServer.setNetwork('down');
    await page.goto('about:blank');
    await page.goto(`${callbackPath}?redirect_url=%2F`).catch(() => undefined);
    // a new tab: the failed tab shows the browser error page, which must not influence the next start
    const next = await page.context().newPage();
    await next.goto('/');
    await expect(listLinks(next)).toHaveCount(total, { timeout: SETTLE_MS });
  });
});
