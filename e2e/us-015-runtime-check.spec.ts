import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { serveCatalog } from './support/catalog';

// Acceptance tests for US-015/AK-7 (runtime check shows the error view). Expectations are derived
// from the fixture directory and the German locale, not hard-coded. Fixtures are only read.
const FIXTURE_DIR = resolve(process.cwd(), 'src/test/fixtures');
const fixture = (name: string) => readFileSync(resolve(FIXTURE_DIR, name), 'utf8');
const names = readdirSync(FIXTURE_DIR).filter((f) => f.endsWith('.json'));
const invalidRules = names.filter((f) => /^invalid-rule-.*\.json$/.test(f));
const invalidAll = names.filter((f) => /^invalid-.*\.json$/.test(f));
const validCatalogs = names.filter((f) => /\.catalog\.json$/.test(f) && f !== 'empty.catalog.json');

const status = JSON.parse(
  readFileSync(resolve(process.cwd(), 'src/i18n/locales/de/status.json'), 'utf8'),
) as { error: { title: string; retry: string }; empty: { title: string } };
const demo = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/data/catalog.json'), 'utf8'),
) as { materials: unknown[] };

// NFR-10: the error view appears within 10 s.
const LIMIT_MS = 10_000;
const entries = (page: Page) => page.locator('main a');

async function expectErrorView(page: Page) {
  await expect(page.getByRole('alert')).toContainText(status.error.title, { timeout: LIMIT_MS });
  await expect(page.getByRole('button', { name: status.error.retry })).toBeVisible();
  await expect(entries(page)).toHaveCount(0);
  await expect(page.getByText(status.empty.title)).toHaveCount(0);
}

test.describe('runtime catalog check in the app (US-015)', () => {
  test('US-015/AK-7: fixture set is not empty (every rule fixture is exercised)', () => {
    expect(invalidRules.length).toBeGreaterThan(0);
    expect(invalidAll.length).toBeGreaterThanOrEqual(invalidRules.length);
  });

  for (const file of invalidAll) {
    test(`US-015/AK-7: ${file} shows error with retry within 10 s, no list`, async ({ page }) => {
      await serveCatalog(page, fixture(file));
      const start = Date.now();
      await page.goto('/');
      await expectErrorView(page);
      expect(Date.now() - start).toBeLessThan(LIMIT_MS);
    });
  }

  test('US-015/AK-7: retry on a still invalid catalog keeps the error; a corrected catalog then loads', async ({
    page,
  }) => {
    let body = fixture('invalid-rule-ref-group.json');
    await page.route('**/data/catalog.json*', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body }),
    );
    await page.goto('/');
    await expectErrorView(page);
    await page.getByRole('button', { name: status.error.retry }).click();
    await expectErrorView(page);
    body = JSON.stringify(demo);
    await page.getByRole('button', { name: status.error.retry }).click();
    await expect(entries(page)).toHaveCount(demo.materials.length);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  // Negative tests: no false alarm for valid data (AK-1, AK-8 through the UI).
  for (const file of validCatalogs) {
    test(`US-015/AK-1: valid ${file} shows no error view`, async ({ page }) => {
      const count = (JSON.parse(fixture(file)) as { materials: unknown[] }).materials.length;
      await serveCatalog(page, fixture(file));
      await page.goto('/');
      await expect(entries(page)).toHaveCount(count, { timeout: LIMIT_MS });
      await expect(page.getByRole('alert')).toHaveCount(0);
    });
  }

  test('US-015/AK-1: empty catalog is shown as empty, not as error', async ({ page }) => {
    await serveCatalog(page, fixture('empty.catalog.json'));
    await page.goto('/');
    await expect(page.getByText(status.empty.title)).toBeVisible({ timeout: LIMIT_MS });
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('US-015/AK-8: minor version with unknown fields is displayed, unknown fields ignored', async ({
    page,
  }) => {
    const count = (JSON.parse(fixture('future-minor.json')) as { materials: unknown[] }).materials
      .length;
    await serveCatalog(page, fixture('future-minor.json'));
    await page.goto('/');
    await expect(entries(page)).toHaveCount(count, { timeout: LIMIT_MS });
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});
