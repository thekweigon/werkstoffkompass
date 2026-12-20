import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations } from './support/a11y';
import { failCatalog, serveCatalog } from './support/catalog';
import { expectTouchTargets } from './support/touch-targets';
import { forceWideFont, horizontalOverflow } from './support/wide-font';

// Task US-001/T6: acceptance tests against the delivered catalog (public/data/catalog.json).
// All expectations are derived from the catalog data and the German locale files, not hard-coded.
type Material = { id: string; number: string; name: string; group: string; standard: string };
type Catalog = { groups: { id: string; order: number }[]; materials: Material[] };

const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');
const catalog = JSON.parse(read('public/data/catalog.json')) as Catalog;
const groupNames = (
  JSON.parse(read('src/i18n/locales/de/catalog.json')) as { group: Record<string, string> }
).group;
const status = JSON.parse(read('src/i18n/locales/de/status.json')) as {
  loading: string;
  error: { title: string; retry: string };
  empty: { title: string };
};
const emptyText = read('src/test/fixtures/empty.catalog.json');
const smallText = read('src/test/fixtures/small.catalog.json');

const hrefOf = (m: Material) => `#/material/${encodeURIComponent(m.id)}`;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const entries = (page: Page) => page.locator('main a');

/** Independent reference order: group order, then material number in natural (numeric-aware) order. */
function expectedOrder(): Material[] {
  const rank = new Map(catalog.groups.map((g) => [g.id, g.order]));
  const collator = new Intl.Collator('en', { numeric: true });
  return [...catalog.materials].sort(
    (a, b) => rank.get(a.group)! - rank.get(b.group)! || collator.compare(a.number, b.number),
  );
}

async function openReal(page: Page) {
  await page.goto('/');
  await expect(entries(page)).toHaveCount(catalog.materials.length);
}

const hrefs = (page: Page) =>
  entries(page).evaluateAll((els) => els.map((e) => e.getAttribute('href')));

test.describe('delivered catalog (US-001)', () => {
  test('US-001/AK-1: list has exactly as many entries as the catalog, each material once', async ({
    page,
  }) => {
    await openReal(page);
    expect(new Set(catalog.materials.map((m) => m.id)).size, 'catalog ids unique').toBe(
      catalog.materials.length,
    );
    const actual = await hrefs(page);
    expect(actual).toHaveLength(catalog.materials.length);
    expect([...actual].sort()).toEqual(catalog.materials.map(hrefOf).sort());
  });

  test('US-001/AK-2: every entry shows number, short name and group, and not the standard', async ({
    page,
  }) => {
    await openReal(page);
    for (const m of catalog.materials) {
      const text = await page.locator(`a[href="${hrefOf(m)}"]`).innerText();
      expect(text).toContain(m.number);
      expect(text).toContain(m.name);
      expect(text).toContain(groupNames[m.group]!);
      const rest = text.replace(m.number, '').replace(m.name, '').replace(groupNames[m.group]!, '');
      expect(rest, `${m.number}: unexpected extra text`).not.toContain(m.standard);
    }
  });

  test('US-001/AK-3: tapping an entry opens the detail route of that material', async ({
    page,
  }) => {
    const sorted = expectedOrder();
    for (const m of [sorted[0]!, sorted[sorted.length - 1]!]) {
      await openReal(page);
      await page.locator(`a[href="${hrefOf(m)}"]`).click();
      await expect(page).toHaveURL(new RegExp(`${escapeRe(hrefOf(m))}$`));
    }
  });

  test('US-001/AK-4: sorted by group order, then ascending by material number (real catalog)', async ({
    page,
  }) => {
    await openReal(page);
    expect(await hrefs(page)).toEqual(expectedOrder().map(hrefOf));
  });

  test('US-001/AK-4: the catalog file is not pre-sorted, so the sort test is meaningful', () => {
    expect(catalog.materials.map(hrefOf)).not.toEqual(expectedOrder().map(hrefOf));
  });

  test('US-001/AK-4: groups form contiguous blocks', async ({ page }) => {
    await openReal(page);
    const labels = (await entries(page).allInnerTexts()).map((t) =>
      Object.values(groupNames).find((g) => t.includes(g))!,
    );
    const blocks = labels.filter((l, i) => i === 0 || l !== labels[i - 1]);
    expect(new Set(blocks).size).toBe(blocks.length);
  });

  test('US-001/AK-6: each entry is one link with number, name and group in its accessible name', async ({
    page,
  }) => {
    await openReal(page);
    for (const m of catalog.materials) {
      await expect(page.locator(`a[href="${hrefOf(m)}"]`)).toHaveAccessibleName(
        new RegExp(
          `${escapeRe(m.number)}\\s+${escapeRe(m.name)}\\s+${escapeRe(groupNames[m.group]!)}`,
        ),
      );
    }
    // Single operable element per entry: nothing interactive nested inside.
    expect(await page.locator('main a a, main a button, main li button').count()).toBe(0);
  });

  test('US-001/AK-6: the list is exposed as one list with one item per material', async ({
    page,
  }) => {
    await openReal(page);
    await expect(page.getByRole('list')).toHaveCount(1);
    await expect(page.getByRole('listitem')).toHaveCount(catalog.materials.length);
  });

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`US-001/AK-6: no WCAG 2.2 AA violations with the real catalog (${colorScheme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await openReal(page);
      await expectNoA11yViolations(page);
    });
  }

  test('US-001/AK-10: overview at 320 px with wide font and 120 % text has no horizontal scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openReal(page);
    await forceWideFont(page);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await page.getByRole('searchbox').fill('x5');
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  for (const width of [320, 375, 430]) {
    test(`US-001/AK-10: real catalog at ${width} px: no horizontal scroll, targets >= 44 px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await openReal(page);
      await expectTouchTargets(page);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      const heights = await entries(page).evaluateAll((els) =>
        els.map((e) => e.getBoundingClientRect().height),
      );
      expect(Math.min(...heights)).toBeGreaterThanOrEqual(43.5);
    });
  }
});

// Without a stored catalog (US-006): every Playwright test has a fresh context and the service worker is blocked,
// so no catalog is stored and these tests keep their meaning for the first start / cleared storage.
test.describe('error, retry, loading, empty (US-001)', () => {
  for (const mode of ['network', 'http', 'format'] as const) {
    test(`US-001/AK-5: ${mode} failure shows message and retry button, no list, no empty hint`, async ({
      page,
    }) => {
      await failCatalog(page, mode);
      await page.goto('/');
      const alert = page.getByRole('alert');
      await expect(alert).toBeVisible();
      await expect(alert).toContainText(status.error.title);
      await expect(page.getByRole('button', { name: status.error.retry })).toBeVisible();
      await expect(entries(page)).toHaveCount(0);
      await expect(page.getByText(status.empty.title)).toHaveCount(0);
      await expect(page.getByText(status.loading)).toHaveCount(0);
    });
  }

  test('US-001/AK-5: a catalog without a materials list is an error, not an empty list', async ({
    page,
  }) => {
    await serveCatalog(page, '{"schemaVersion":"1.0.0"}');
    await page.goto('/');
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByText(status.empty.title)).toHaveCount(0);
  });

  test('US-001/AK-5: error view has no a11y violations (dark)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await failCatalog(page, 'network');
    await page.goto('/');
    await expect(page.getByRole('alert')).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test('US-001/AK-7: retry that fails again keeps the error; a later retry shows the real catalog', async ({
    page,
  }) => {
    await failCatalog(page, 'http');
    await page.goto('/');
    await page.getByRole('button', { name: status.error.retry }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(entries(page)).toHaveCount(0);

    await page.unroute('**/data/catalog.json*');
    await page.getByRole('button', { name: status.error.retry }).click();
    await expect(entries(page)).toHaveCount(catalog.materials.length);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByRole('button', { name: status.error.retry })).toHaveCount(0);
  });

  test('US-001/AK-7: keyboard focus after "Erneut versuchen" is not lost to BODY (WCAG 2.4.3)', async ({
    page,
  }) => {
    await failCatalog(page, 'network');
    await page.goto('/');
    await page.getByRole('button', { name: status.error.retry }).focus();
    await page.unroute('**/data/catalog.json*');
    await page.keyboard.press('Enter');
    await expect(entries(page)).toHaveCount(catalog.materials.length);
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    const active = await page.evaluate(() => document.activeElement?.tagName ?? 'none');
    expect(active).not.toBe('BODY');
  });

  test('US-001/AK-8: while loading, an announced status is shown, no error and no list', async ({
    page,
  }) => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    await page.route('**/data/catalog.json*', async (route) => {
      await gate;
      await route.fulfill({ status: 200, contentType: 'application/json', body: smallText });
    });
    await page.goto('/');
    const loading = page.getByRole('status');
    await expect(loading).toContainText(status.loading);
    await expect(loading).toHaveAttribute('aria-live', 'polite');
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(entries(page)).toHaveCount(0);
    await expect(page.getByText(status.empty.title)).toHaveCount(0);
    release();
    await expect(entries(page).first()).toBeVisible();
    await expect(page.getByText(status.loading)).toHaveCount(0);
  });

  test('US-001/AK-9: empty catalog shows "Katalog ist leer", no error, no list', async ({
    page,
  }) => {
    await serveCatalog(page, emptyText);
    await page.goto('/');
    await expect(page.getByRole('status')).toContainText(status.empty.title);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(entries(page)).toHaveCount(0);
    await expectNoA11yViolations(page);
  });
});
