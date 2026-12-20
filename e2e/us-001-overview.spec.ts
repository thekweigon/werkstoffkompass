import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations } from './support/a11y';
import { failCatalog, serveCatalog } from './support/catalog';
import { expectTouchTargets } from './support/touch-targets';

// Task US-001/T5: overview and catalog status against fixtures (the delivered catalog is acceptance-tested by T6).
function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8')) as T;
}
const smallText = readFileSync(
  resolve(process.cwd(), 'src/test/fixtures/small.catalog.json'),
  'utf8',
);
const small = JSON.parse(smallText) as {
  groups: { id: string; order: number }[];
  materials: { id: string; number: string; name: string; group: string }[];
};
const groupNames = readJson<{ group: Record<string, string> }>(
  'src/i18n/locales/de/catalog.json',
).group;
const status = readJson<{ error: { retry: string }; empty: { title: string } }>(
  'src/i18n/locales/de/status.json',
);

async function openOverview(page: Page) {
  await serveCatalog(page, smallText);
  await page.goto('/');
  await expect(page.locator('main a')).toHaveCount(small.materials.length);
}

test.describe('overview (US-001)', () => {
  test('US-001/AK-1, AK-2: one entry per material with number, name and group', async ({
    page,
  }) => {
    await openOverview(page);
    for (const m of small.materials) {
      const link = page.locator(`a[href="#/material/${encodeURIComponent(m.id)}"]`);
      await expect(link).toHaveCount(1);
      await expect(link).toContainText(m.number);
      await expect(link).toContainText(m.name);
      await expect(link).toContainText(groupNames[m.group]!);
    }
  });

  test('US-001/AK-4: sorted by group order, then by number', async ({ page }) => {
    await openOverview(page);
    const order = new Map(small.groups.map((g) => [g.id, g.order]));
    const groups = small.materials.map((m) => order.get(m.group)!);
    const expectedGroupSequence = [...groups].sort((a, b) => a - b);
    const texts = await page.locator('main a').allInnerTexts();
    const sequence = texts.map((text) => {
      const m = small.materials.find((x) => text.includes(x.name) && text.startsWith(x.number));
      return order.get(m!.group)!;
    });
    expect(sequence).toEqual(expectedGroupSequence);
  });

  test('US-001/AK-3: tapping an entry opens its detail route', async ({ page }) => {
    await openOverview(page);
    const first = page.locator('main a').first();
    const href = await first.getAttribute('href');
    await first.click();
    await expect(page).toHaveURL(new RegExp(`${href!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
  });

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`US-001/AK-6: no a11y violations (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await openOverview(page);
      await expectNoA11yViolations(page);
    });
  }

  for (const width of [320, 375, 430]) {
    test(`US-001/AK-10: touch targets and no horizontal scroll at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await openOverview(page);
      await expectTouchTargets(page);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test('US-001/AK-5, AK-7: error with retry, then the list appears', async ({ page }) => {
    await failCatalog(page, 'http');
    await page.goto('/');
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.locator('main a')).toHaveCount(0);
    await expectNoA11yViolations(page);

    await page.unroute('**/data/catalog.json*');
    await serveCatalog(page, smallText);
    await page.getByRole('button', { name: status.error.retry }).click();
    await expect(page.locator('main a')).toHaveCount(small.materials.length);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('US-001/AK-9: empty catalog shows the hint', async ({ page }) => {
    await serveCatalog(
      page,
      readFileSync(resolve(process.cwd(), 'src/test/fixtures/empty.catalog.json'), 'utf8'),
    );
    await page.goto('/');
    await expect(page.getByRole('status')).toContainText(status.empty.title);
  });
});
