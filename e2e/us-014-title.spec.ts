import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { failCatalog, serveCatalog } from './support/catalog';

// Task US-014/T2: acceptance tests for page titles. Expectations come from the text catalog
// (src/i18n/locales/<lang>/title.json) and the delivered catalog, not from hard-coded strings.
type Lang = 'de' | 'fr';
type TitleTexts = {
  app: string;
  separator: string;
  overview: string;
  material: string;
  notFound: string;
};
function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8')) as T;
}
const T: Record<Lang, TitleTexts> = {
  de: readJson<TitleTexts>('src/i18n/locales/de/title.json'),
  fr: readJson<TitleTexts>('src/i18n/locales/fr/title.json'),
};
const nativeName = (l: Lang) =>
  readJson<{ nativeName: string }>(`src/i18n/locales/${l}/meta.json`).nativeName;
const groupLabel = (l: Lang) =>
  readJson<{ label: string }>(`src/i18n/locales/${l}/language.json`).label;
const catalogJson = readFileSync(resolve(process.cwd(), 'public/data/catalog.json'), 'utf8');
const catalog = JSON.parse(catalogJson) as {
  materials: { id: string; number: string; name: string }[];
};
const material = catalog.materials[0]!;
const other = catalog.materials[1]!;
const LOCALE: Record<Lang, string> = { de: 'de-DE', fr: 'fr-CH' };

const compose = (l: Lang, view?: string) =>
  view === undefined ? T[l].app : `${view}${T[l].separator}${T[l].app}`;
const detailHash = (id: string) => `/#/material/${encodeURIComponent(id)}`;
const switchTo = (page: Page, from: Lang, to: Lang) =>
  page
    .getByRole('group', { name: groupLabel(from) })
    .getByRole('button', { name: nativeName(to) })
    .click();
const marker = (page: Page) =>
  page.evaluate(() => (window as unknown as { __marker?: number }).__marker);

type View = {
  name: string;
  hash: string;
  prepare?: (p: Page) => Promise<void>;
  title: (l: Lang) => string;
};
const views: View[] = [
  { name: 'overview', hash: '/#/', title: (l) => compose(l, T[l].overview) },
  {
    name: 'detail',
    hash: detailHash(material.id),
    title: (l) => compose(l, `${material.number} ${material.name}`),
  },
  { name: 'not found', hash: detailHash('unknown-xyz'), title: (l) => compose(l, T[l].notFound) },
  { name: 'unknown route', hash: '/#/no/such/route', title: (l) => compose(l, T[l].overview) },
  {
    name: 'catalog error (overview)',
    hash: '/#/',
    prepare: (p) => failCatalog(p, 'http'),
    title: (l) => compose(l),
  },
  {
    name: 'catalog error (detail address)',
    hash: detailHash(material.id),
    prepare: (p) => failCatalog(p, 'http'),
    title: (l) => compose(l, T[l].material),
  },
];

for (const l of ['de', 'fr'] as const) {
  test.describe(`titles and axe (${l})`, () => {
    test.use({ locale: LOCALE[l] });
    for (const v of views) {
      for (const colorScheme of ['light', 'dark'] as const) {
        test(`US-014/AK-1, US-014/AK-2, US-014/AK-3, US-014/AK-4, US-014/AK-7: ${v.name}, ${l}, ${colorScheme}: title and axe document-title`, async ({
          page,
        }) => {
          await page.emulateMedia({ colorScheme });
          await v.prepare?.(page);
          await page.goto(v.hash);
          await expect(page).toHaveTitle(v.title(l));
          const title = await page.title();
          expect(title.trim()).not.toBe('');
          expect(title).not.toMatch(/undefined|null|\{\{|\{[a-z]+\}/i);
          const results = await new AxeBuilder({ page }).withRules(['document-title']).analyze();
          expect(results.violations.map((x) => x.id)).toEqual([]);
          expect(results.passes.map((x) => x.id)).toContain('document-title');
        });
      }
    }
  });
}

test.describe('AK-4 further states', () => {
  test.use({ locale: LOCALE.de });
  for (const mode of ['network', 'format'] as const) {
    test(`US-014/AK-4: catalog failure "${mode}" gives the app name`, async ({ page }) => {
      await failCatalog(page, mode);
      await page.goto('/#/');
      await expect(page).toHaveTitle(compose('de'));
    });
  }

  test('US-014/AK-4: while the catalog loads the title is the app name, afterwards the view title', async ({
    page,
  }) => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    await page.route('**/data/catalog.json*', async (route) => {
      await gate;
      await route.fulfill({ status: 200, contentType: 'application/json', body: catalogJson });
    });
    await page.goto('/#/');
    expect(await page.title()).toBe(compose('de'));
    release();
    await expect(page).toHaveTitle(compose('de', T.de.overview));
  });

  test('US-014/AK-4: empty catalog gives a regular title without placeholders', async ({
    page,
  }) => {
    await serveCatalog(page, JSON.stringify({ ...JSON.parse(catalogJson), materials: [] }));
    await page.goto('/#/');
    await expect.poll(() => page.title()).toMatch(new RegExp(`${T.de.app}$`));
    expect(await page.title()).not.toMatch(/undefined|null/i);
  });
});

test.describe('navigation and language', () => {
  test.use({ locale: LOCALE.de });

  test('US-014/AK-5: title follows overview -> detail -> back -> forward without reload', async ({
    page,
  }) => {
    await page.goto('/#/');
    await expect(page).toHaveTitle(compose('de', T.de.overview));
    await page.evaluate(() => Object.assign(window, { __marker: 1 }));
    await page.locator(`a[href="#/material/${encodeURIComponent(other.id)}"]`).click();
    await expect(page).toHaveTitle(compose('de', `${other.number} ${other.name}`));
    await page.goBack();
    await expect(page).toHaveTitle(compose('de', T.de.overview));
    await page.goForward();
    await expect(page).toHaveTitle(compose('de', `${other.number} ${other.name}`));
    expect(await marker(page)).toBe(1);
  });

  test('US-014/AK-5: direct address, then change of address, changes the title', async ({
    page,
  }) => {
    await page.goto(detailHash(material.id));
    await expect(page).toHaveTitle(compose('de', `${material.number} ${material.name}`));
    await page.evaluate(() => (location.hash = '#/material/unknown-xyz'));
    await expect(page).toHaveTitle(compose('de', T.de.notFound));
    await page.evaluate(() => (location.hash = '#/'));
    await expect(page).toHaveTitle(compose('de', T.de.overview));
  });

  test('US-014/AK-6: language switch changes the title on overview, detail and not-found without reload', async ({
    page,
  }) => {
    await page.goto('/#/');
    await page.evaluate(() => Object.assign(window, { __marker: 1 }));
    await switchTo(page, 'de', 'fr');
    await expect(page).toHaveTitle(compose('fr', T.fr.overview));
    expect(await marker(page)).toBe(1);
    await page.evaluate(
      (h) => (location.hash = h),
      `#/material/${encodeURIComponent(material.id)}`,
    );
    await expect(page).toHaveTitle(compose('fr', `${material.number} ${material.name}`));
    await page.evaluate(() => (location.hash = '#/material/unknown-xyz'));
    await expect(page).toHaveTitle(compose('fr', T.fr.notFound));
    await switchTo(page, 'fr', 'de');
    await expect(page).toHaveTitle(compose('de', T.de.notFound));
    expect(await marker(page)).toBe(1);
  });

  test('US-014/AK-6: language switch on the error view keeps an app-name title', async ({
    page,
  }) => {
    await failCatalog(page, 'http');
    await page.goto('/#/');
    await switchTo(page, 'de', 'fr');
    await expect(page).toHaveTitle(compose('fr'));
  });
});

test.describe('title texts', () => {
  test('US-014/AK-8: every reachable view yields a non-empty title without "undefined"', async ({
    page,
  }) => {
    for (const v of views.filter((x) => !x.prepare)) {
      await page.goto(v.hash);
      await expect(page).toHaveTitle(/.+/);
      expect(await page.title()).not.toMatch(/undefined/);
    }
  });

  test('US-014/AK-9: title texts exist in German and French with identical keys and no empty values', () => {
    expect(Object.keys(T.fr).sort()).toEqual(Object.keys(T.de).sort());
    for (const l of ['de', 'fr'] as const)
      for (const [k, v] of Object.entries(T[l])) expect(v, `${l}.${k}`).toBeTruthy();
  });
});
