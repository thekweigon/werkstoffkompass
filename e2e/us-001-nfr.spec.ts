import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { failCatalog } from './support/catalog';

// Task US-001/T6: NFR-05 (size, throttled load) and NFR-10 (error within 10 s).
const root = process.cwd();
const catalogCount = (
  JSON.parse(readFileSync(resolve(root, 'public/data/catalog.json'), 'utf8')) as {
    materials: unknown[];
  }
).materials.length;
const retryLabel = (
  JSON.parse(readFileSync(resolve(root, 'src/i18n/locales/de/status.json'), 'utf8')) as {
    error: { retry: string };
  }
).error.retry;

function distFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? distFiles(p) : [p];
  });
}

test.describe('NFR-05 size and load time (US-001)', () => {
  test('US-001/NFR-05: delivered files total <= 500 KB gzip, catalog included', () => {
    const files = distFiles(resolve(root, 'dist'));
    expect(files.length).toBeGreaterThan(0);
    const total = files.reduce((sum, f) => sum + gzipSync(readFileSync(f), { level: 9 }).length, 0);
    expect(total).toBeLessThanOrEqual(500_000);
    expect(files.some((f) => f.endsWith(join('data', 'catalog.json')))).toBe(true);
  });

  test('US-001/NFR-05: list visible <= 3 s at 1.6 Mbit/s and 150 ms latency (gzip, as served by vite preview)', async ({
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
    await expect(page.locator('main a')).toHaveCount(catalogCount, { timeout: 3000 });
    const elapsed = Date.now() - start;
    console.log(`throttled load until list visible: ${elapsed} ms`);
    expect(elapsed).toBeLessThanOrEqual(3000);
  });
});

test.describe('NFR-10 error within 10 s (US-001)', () => {
  test('US-001/NFR-10: a request that never answers yields the error with retry within 10 s', async ({
    page,
  }) => {
    test.setTimeout(30_000);
    await failCatalog(page, 'timeout');
    const start = Date.now();
    await page.goto('/');
    await expect(page.getByRole('status')).toBeVisible();
    await expect(page.getByRole('alert')).toBeVisible({ timeout: 10_000 });
    const elapsed = Date.now() - start;
    console.log(`timeout error shown after: ${elapsed} ms`);
    expect(elapsed).toBeLessThanOrEqual(10_000);
    await expect(page.getByRole('button', { name: retryLabel })).toBeVisible();
    await expect(page.locator('main a')).toHaveCount(0);
  });

  test('US-001/NFR-10: a refused connection shows the error quickly, not an endless loading state', async ({
    page,
  }) => {
    await failCatalog(page, 'network');
    await page.goto('/');
    await expect(page.getByRole('alert')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('status')).toHaveCount(0);
  });
});
