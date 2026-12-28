import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations } from './support/a11y';
import { readDeliveredCatalog } from './support/catalog';
import {
  dateLine,
  expectedCatalogLine,
  readJson,
  textOf,
  texts,
  type Tree,
} from './support/status';

// US-022: English as a further language. Texts come from the locale files, nothing is hard-coded.
// Layout (320 px, enlarged text, word wrap) and the switcher are covered by the US-003/US-004 specs, which include `en`.
const en = texts('en');
const title = readJson<Tree>('src/i18n/locales/en/title.json');
const names = readJson<{ group: Record<string, string>; element: Record<string, string> }>(
  'src/i18n/locales/en/catalog.json',
);
const catalog = readDeliveredCatalog();
const htmlLang = (page: Page) => page.evaluate(() => document.documentElement.lang);
const languageButton = (page: Page, code: 'de' | 'fr' | 'en') =>
  page.getByRole('group').getByRole('button', { name: texts(code).meta.nativeName });
const flatten = (o: unknown, prefix = ''): string[] =>
  Object.entries(o as Record<string, unknown>).flatMap(([k, v]) =>
    typeof v === 'object' && v ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

for (const locale of ['en-US', 'en-GB']) {
  test.describe(`device language ${locale}`, () => {
    test.use({ locale });
    test(`US-022/AK-1: first open with ${locale} shows English`, async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.overview.title);
      expect(await htmlLang(page)).toBe('en');
      await expect(page).toHaveTitle(`${title.overview}${title.separator}${title.app}`);
    });
  });
}

test.describe('English texts', () => {
  test.use({ locale: 'en-US' });

  test('US-022/AK-3: detail view shows group, element names and labels in English; designations stay', async ({
    page,
  }) => {
    const m = catalog.materials[0]!;
    await page.goto(`/#/material/${encodeURIComponent(m.id)}`);
    await expect(page.getByRole('table')).toBeVisible();
    const elementNames = await page.locator('tbody td:nth-child(2)').allInnerTexts();
    expect(elementNames.map((s) => s.trim())).toEqual(
      m.composition.map((c) => names.element[c.element]),
    );
    await expect(page.locator('main')).toContainText(names.group[m.group]!);
    await expect(page.locator('main')).toContainText(m.number);
    await expect(page.locator('main')).toContainText(m.name);
  });

  test('US-022/AK-4: numbers and dates follow English rules', async ({ page }) => {
    const m = catalog.materials.find((x) => x.composition.some((c) => c.max === 0.07))!;
    const row = m.composition.findIndex((c) => c.max === 0.07);
    await page.goto(`/#/material/${encodeURIComponent(m.id)}`);
    const cell = page.locator('tbody tr').nth(row).locator('td').last();
    await expect(cell).toContainText('≤ 0.07');
    await page.goto('/#/');
    await expect(dateLine(page)).toBeVisible();
    expect(await textOf(dateLine(page))).toBe(expectedCatalogLine('en', catalog.catalogVersion));
  });

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`US-022/AK-5: no a11y violations in English (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto('/#/');
      await expect(page.locator('main li').first()).toBeVisible();
      await expectNoA11yViolations(page);
      await page.goto(`/#/material/${encodeURIComponent(catalog.materials[0]!.id)}`);
      await expect(page.getByRole('table')).toBeVisible();
      await expectNoA11yViolations(page);
    });
  }
});

test.describe('switching to English', () => {
  test.use({ locale: 'de-DE' });
  test('US-022/AK-2: the choice changes all texts without reload and survives a restart', async ({
    page,
  }) => {
    await page.goto('/');
    await page.evaluate(() => Object.assign(window, { __marker: 1 }));
    await languageButton(page, 'en').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.overview.title);
    expect(await htmlLang(page)).toBe('en');
    expect(await page.evaluate(() => (window as unknown as { __marker: number }).__marker)).toBe(1);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.overview.title);
    await languageButton(page, 'de').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(texts('de').overview.title);
  });
});

test('US-022/AK-6: every German key exists in English and vice versa (locale files)', () => {
  for (const ns of readdirSync(resolve(process.cwd(), 'src/i18n/locales/de'))) {
    const keys = (lang: string) => flatten(readJson(`src/i18n/locales/${lang}/${ns}`)).sort();
    expect(keys('en'), ns).toEqual(keys('de'));
  }
});

// Release 0.3.0 regression: views whose older specs only run in German and French.
test.describe('release 0.3.0 regression in English', () => {
  test.use({ locale: 'en-US' });
  const detailHash = (id: string) => `/#/material/${encodeURIComponent(id)}`;
  const titled = (view: string) => `${view}${title.separator}${title.app}`;

  test('US-022/AK-2, US-014/AK-2, US-014/AK-3: detail and not-found titles in English', async ({
    page,
  }) => {
    const m = catalog.materials[0]!;
    await page.goto(detailHash(m.id));
    await expect(page).toHaveTitle(titled(`${m.number} ${m.name}`));
    await page.goto(detailHash('unknown-xyz'));
    await expect(page).toHaveTitle(titled(title.notFound!));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      readJson<Tree>('src/i18n/locales/en/detail.json').notFound!.title!,
    );
  });

  test('US-022/AK-3, US-009/AK-2, US-009/AK-9: equivalents heading and note in English; designations stay', async ({
    page,
  }) => {
    const eq = readJson<Tree>('src/i18n/locales/en/equivalents.json');
    const m = (catalog.materials as { id: string; designations?: { value: string }[] }[]).find(
      (x) => x.designations?.length,
    )!;
    await page.goto(detailHash(m.id));
    await expect(page.getByRole('heading', { level: 2, name: eq.heading! })).toBeVisible();
    await expect(page.getByText(eq.note!, { exact: true })).toBeVisible();
    for (const d of m.designations!) await expect(page.locator('main')).toContainText(d.value);
  });

  test('US-022/AK-3, US-002/AK-5: result count and empty result in English', async ({ page }) => {
    const search = readJson<Tree>('src/i18n/locales/en/search.json');
    const count = (n: number) =>
      (n === 1 ? search.count_one! : search.count_other!).replace('{n}', String(n));
    await page.goto('/#/');
    await expect(page.getByText(count(catalog.materials.length), { exact: true })).toBeVisible();
    const field = page.getByLabel(search.term!.label!, { exact: true });
    await field.fill(catalog.materials[0]!.number);
    await expect(page.getByText(count(1), { exact: true })).toBeVisible();
    await field.fill('zzzz');
    await expect(page.getByText(search.none!.title!, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: search.none!.reset! }).click();
    await expect(page.getByText(count(catalog.materials.length), { exact: true })).toBeVisible();
  });
});
