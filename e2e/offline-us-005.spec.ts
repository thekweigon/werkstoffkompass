import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { readDeliveredCatalog } from './support/catalog';
import { expect, headersFor, parseHeaders, startAppServer, test } from './support/app-server';

// Task US-005/T2: offline acceptance tests (ADR-0006 "Aenderung Release 2", ADR-0009).
// The network is controlled by the test server (e2e/support/app-server.ts), never by the browser
// (guard G15: no browser offline switch and no request interception in e2e/offline-*.spec.ts).
// Expectations are derived from data (catalog, dist, server state), not hard-coded.
test.use({ serviceWorkers: 'allow' });

/** NFR-05 budget: list visible within 3 s on simulated 4G (1.6 Mbit/s, 150 ms). A requirement, not a wait. */
const FIRST_LOAD_BUDGET_MS = 3000;
const catalog = readDeliveredCatalog();
const catalogPath = '/data/catalog.json';
const swPath = '/sw.js';
const header = (page: Page) => page.locator('header[data-slot="app-header"]');
const switcher = (page: Page) => header(page).getByRole('group');
const listItems = (page: Page) => page.locator('main a');

/** Waits until the service worker is active and controls the page (first visit: claim after activation). */
async function waitForServiceWorkerControl(page: Page): Promise<void> {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

/** A new version is installed and waits for activation (poll: waitForFunction does not await promises). */
const waitForWaitingWorker = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting != null),
    )
    .toBe(true);

const cacheNames = (page: Page) => page.evaluate(() => caches.keys());

async function expectShell(page: Page) {
  await expect(header(page)).toBeVisible();
  await expect(switcher(page)).toBeVisible();
  await expect(switcher(page).getByRole('button')).not.toHaveCount(0);
}

test.describe('US-005 offline scaffold', () => {
  test('US-005/AK-1: reload without network shows header and language switcher, not a browser error page', async ({
    page,
    appServer,
  }) => {
    await page.goto('/');
    await expect(listItems(page)).toHaveCount(catalog.materials.length);
    await waitForServiceWorkerControl(page);

    appServer.setNetwork('down');
    await page.reload();
    await expectShell(page);
    // page is the app, not the browser's error page
    expect(new URL(page.url()).origin).toBe(new URL(appServer.url).origin);
    await expect(page.locator('#root')).not.toBeEmpty();
  });

  test('US-005/AK-1: a new page without network also starts with header and switcher', async ({
    page,
    appServer,
  }) => {
    await page.goto('/');
    await waitForServiceWorkerControl(page);
    appServer.setNetwork('down');
    const fresh = await page.context().newPage();
    await fresh.goto('/');
    await expectShell(fresh);
  });

  test('US-005/AK-2: detail address opened without network loads the app and keeps the address', async ({
    page,
    appServer,
  }) => {
    const id = catalog.materials[0]!.id;
    await page.goto('/');
    await expect(listItems(page)).toHaveCount(catalog.materials.length);
    await waitForServiceWorkerControl(page);

    appServer.setNetwork('down');
    const fresh = await page.context().newPage();
    const hash = `#/material/${encodeURIComponent(id)}`;
    await fresh.goto(`/${hash}`);
    await expectShell(fresh);
    // The address is evaluated by the app, not rewritten (the material itself needs the catalog: US-006).
    expect(await fresh.evaluate(() => window.location.hash)).toBe(hash);
    await expect(fresh.locator('main')).not.toBeEmpty();
  });

  test('US-005/AK-3: without service worker support the app works online and shows no error', async ({
    page,
    appServer,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'serviceWorker', {
        get: () => undefined,
        configurable: true,
      });
    });
    await page.goto('/');
    await expect(listItems(page)).toHaveCount(catalog.materials.length);
    await page.waitForLoadState('load');
    await expect(page.getByRole('alert')).toHaveCount(0);
    expect(errors).toEqual([]);
    expect(appServer.requests(swPath)).toBe(0);
  });

  test('US-005/AK-3: a failing registration shows no error and the list appears', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      ServiceWorkerContainer.prototype.register = () =>
        Promise.reject(new DOMException('storage blocked', 'SecurityError'));
    });
    await page.goto('/');
    await expect(listItems(page)).toHaveCount(catalog.materials.length);
    await page.waitForLoadState('load');
    await expect(page.getByRole('alert')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('US-005/AK-4: after activating a new version only the new cache remains', async ({
    page,
    appServer,
  }) => {
    await page.goto('/');
    await waitForServiceWorkerControl(page);
    const oldName = `wk-app-${appServer.swVersion()}`;
    expect(await cacheNames(page)).toEqual([oldName]);

    appServer.setSwVariant('v2');
    const newName = `wk-app-${appServer.swVersion()}`;
    expect(newName).not.toBe(oldName);
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg!.update();
    });
    await waitForWaitingWorker(page);
    // the old version still serves until the new one is told to take over (US-008 owns that step)
    expect(await cacheNames(page)).toContain(oldName);
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      reg!.waiting?.postMessage({ type: 'SKIP_WAITING' });
    });
    await expect.poll(() => cacheNames(page)).toEqual([newName]);
  });

  test('US-005/AK-4: a second update leaves exactly one cache again', async ({
    page,
    appServer,
  }) => {
    await page.goto('/');
    await waitForServiceWorkerControl(page);
    for (const tag of ['v2', 'v3']) {
      appServer.setSwVariant(tag);
      await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg!.update();
      });
      await waitForWaitingWorker(page);
      await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        reg!.waiting?.postMessage({ type: 'SKIP_WAITING' });
      });
      await expect.poll(() => cacheNames(page)).toEqual([`wk-app-${appServer.swVersion()}`]);
    }
  });

  test('US-005/AK-5: service worker registration starts only after the load event', async ({
    page,
    appServer,
  }) => {
    await page.goto('/');
    await waitForServiceWorkerControl(page);
    const loadEventStart = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return performance.timeOrigin + nav.loadEventStart;
    });
    const first = appServer.requestTimes(swPath)[0];
    expect(first).toBeDefined();
    // 5 ms: timer resolution of the browser clock
    expect(first!).toBeGreaterThanOrEqual(loadEventStart - 5);
  });

  test('US-005/AK-5: first visit on simulated 4G shows the list within 3 s with the service worker allowed', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'CDP throttling is Chromium only (ADR-0006)');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1_000_000) / 8,
      uploadThroughput: (1.6 * 1_000_000) / 8,
    });
    const start = Date.now();
    await page.goto('/');
    await expect(listItems(page)).toHaveCount(catalog.materials.length, {
      timeout: FIRST_LOAD_BUDGET_MS,
    });
    const elapsed = Date.now() - start;
    console.log(`US-005/AK-5 first load with service worker allowed: ${elapsed} ms`);
    expect(elapsed).toBeLessThanOrEqual(FIRST_LOAD_BUDGET_MS);
  });

  test('US-005/AK-7: the server delivers sw.js with no-cache and a CSP that allows own workers', async ({
    page,
    appServer,
  }) => {
    const res = await fetch(new URL(swPath, appServer.url));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-cache');
    expect(res.headers.get('content-type') ?? '').toContain('javascript');
    expect(res.headers.get('content-security-policy') ?? '').toMatch(/worker-src 'self'/);
    // and the browser accepts it under that policy
    await page.goto('/');
    await waitForServiceWorkerControl(page);
  });

  test('US-005/AK-8: catalog requests reach the network on every load, nothing but own GET files is stored', async ({
    page,
    appServer,
  }) => {
    await page.goto('/');
    await expect(listItems(page)).toHaveCount(catalog.materials.length);
    await waitForServiceWorkerControl(page);
    const afterFirst = appServer.requests(catalogPath);
    expect(afterFirst).toBeGreaterThan(0);

    await page.reload();
    await expect(listItems(page)).toHaveCount(catalog.materials.length);
    const afterSecond = appServer.requests(catalogPath);
    expect(afterSecond).toBeGreaterThan(afterFirst);
    await page.reload();
    await expect(listItems(page)).toHaveCount(catalog.materials.length);
    expect(appServer.requests(catalogPath)).toBeGreaterThan(afterSecond);

    // non-GET and unknown GET requests pass through: the server sees each one, the cache never does
    const probes = await page.evaluate(async () => {
      await fetch('/probe-post', { method: 'POST', body: 'x' });
      await fetch('/probe-post', { method: 'POST', body: 'x' });
      await fetch('/probe-get');
      await fetch('/probe-get');
      const keys: string[] = [];
      for (const name of await caches.keys()) {
        for (const r of await (await caches.open(name)).keys()) keys.push(r.url);
      }
      return { keys, origin: window.location.origin };
    });
    expect(appServer.requests('/probe-post')).toBe(2);
    expect(appServer.requests('/probe-get')).toBe(2);
    expect(probes.keys.length).toBeGreaterThan(0);
    for (const key of probes.keys) {
      expect(key.startsWith(probes.origin)).toBe(true);
      expect(key).not.toContain('/data/');
      expect(key).not.toContain('/probe-');
    }
  });
});

// Self-test of the test server: later stories (US-006, US-008) rely on its modes.
test.describe('app-server self-test (US-005/T2)', () => {
  const get = (base: string, path: string, init?: RequestInit) => fetch(new URL(path, base), init);

  test('US-005/AK-7: parseHeaders/headersFor apply the rules of dist/_headers by path', () => {
    const text = readFileSync(resolve(process.cwd(), 'dist/_headers'), 'utf8');
    const rules = parseHeaders(text);
    expect(headersFor(rules, '/sw.js')['Cache-Control']).toBe('no-cache');
    expect(headersFor(rules, '/assets/a.js')['Cache-Control']).toContain('immutable');
    expect(headersFor(rules, '/index.html')['Content-Security-Policy']).toBeDefined();
  });

  test('US-005/AK-8: serves dist with headers, answers 404 for unknown paths and counts requests per path', async ({
    appServer,
  }) => {
    const index = await get(appServer.url, '/');
    expect(index.status).toBe(200);
    expect(index.headers.get('cache-control')).toBe('no-cache');
    expect(await index.text()).toContain('<div id="root">');
    expect((await get(appServer.url, '/nope.txt')).status).toBe(404);
    await get(appServer.url, '/data/catalog.json?x=1');
    await get(appServer.url, '/data/catalog.json');
    expect(appServer.requests('/data/catalog.json')).toBe(2);
    expect(appServer.requests('/never')).toBe(0);
    expect(appServer.requestTimes('/data/catalog.json')).toHaveLength(2);
  });

  test('US-005/AK-1: setNetwork down drops connections and does not count requests; up restores service', async ({
    appServer,
  }) => {
    expect((await get(appServer.url, '/')).status).toBe(200);
    const before = appServer.requests('/');
    appServer.setNetwork('down');
    await expect(get(appServer.url, '/')).rejects.toThrow();
    expect(appServer.requests('/')).toBe(before);
    appServer.setNetwork('up');
    expect((await get(appServer.url, '/')).status).toBe(200);
  });

  test('US-005/AK-5: gzip only for compressible types and only when accepted; bad paths are 400/404', async ({
    appServer,
  }) => {
    const plain = await get(appServer.url, '/', { headers: { 'accept-encoding': 'identity' } });
    expect(plain.headers.get('content-encoding')).toBeNull();
    const zipped = await get(appServer.url, '/', { headers: { 'accept-encoding': 'gzip' } });
    expect(zipped.headers.get('content-encoding')).toBe('gzip');
    expect(await zipped.text()).toBe(await plain.text());
    expect((await get(appServer.url, '/%E0%A4%A')).status).toBe(400);
    expect((await get(appServer.url, '/%2e%2e/package.json')).status).toBe(404);
  });

  test('US-005/AK-8: setCatalog modes: dist, body, status, hang, abort-midway', async ({
    appServer,
  }) => {
    const original = readFileSync(resolve(process.cwd(), 'dist/data/catalog.json'), 'utf8');
    expect(await (await get(appServer.url, catalogPath)).text()).toBe(original);

    appServer.setCatalog({ body: '{"x":1}' });
    expect(await (await get(appServer.url, catalogPath)).text()).toBe('{"x":1}');

    appServer.setCatalog({ status: 503 });
    expect((await get(appServer.url, catalogPath)).status).toBe(503);

    appServer.setCatalog('hang');
    await expect(
      get(appServer.url, catalogPath, { signal: AbortSignal.timeout(500) }),
    ).rejects.toThrow();

    appServer.setCatalog('abort-midway');
    const res = await get(appServer.url, catalogPath);
    await expect(res.text()).rejects.toThrow();

    appServer.setCatalog('dist');
    expect(await (await get(appServer.url, catalogPath)).text()).toBe(original);
  });

  test('US-005/AK-4: setSwVariant changes only the version marker; null restores the original', async ({
    appServer,
  }) => {
    const dist = readFileSync(resolve(process.cwd(), 'dist/sw.js'), 'utf8');
    const original = appServer.swVersion();
    expect(dist).toContain(`//# wk-sw-version=${original}`);
    expect(await (await get(appServer.url, swPath)).text()).toBe(dist);

    appServer.setSwVariant('v2');
    const changed = await (await get(appServer.url, swPath)).text();
    expect(appServer.swVersion()).not.toBe(original);
    expect(changed).toBe(dist.replaceAll(original, appServer.swVersion()));

    appServer.setSwVariant(null);
    expect(appServer.swVersion()).toBe(original);
    expect(await (await get(appServer.url, swPath)).text()).toBe(dist);
  });

  test('US-005/AK-1: each server has its own port and can be closed', async () => {
    const a = await startAppServer();
    try {
      const b = await startAppServer();
      try {
        expect(a.url).not.toBe(b.url);
        await a.close();
        await expect(get(a.url, '/')).rejects.toThrow();
        expect((await get(b.url, '/')).status).toBe(200);
      } finally {
        await b.close();
      }
    } finally {
      await a.close().catch(() => undefined);
    }
  });
});
