import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations } from './support/a11y';
import { failCatalog } from './support/catalog';
import { expectTouchTargets } from './support/touch-targets';

// Task US-004/T2: acceptance tests; texts are read from the locale files, not hard-coded.
// Locale files are nested string trees; Tree & string lets tests index them like the app does.
interface Tree {
  [key: string]: Tree & string;
}
function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8')) as T;
}
type Lang = 'de' | 'fr';
const NAMESPACES = readdirSync(resolve(process.cwd(), 'src/i18n/locales/de')).filter((f) =>
  f.endsWith('.json'),
);
const L = (lang: Lang) => ({
  overview: readJson<Tree>(`src/i18n/locales/${lang}/overview.json`),
  detail: readJson<Tree>(`src/i18n/locales/${lang}/detail.json`),
  equivalents: readJson<Tree>(`src/i18n/locales/${lang}/equivalents.json`),
  search: readJson<Tree>(`src/i18n/locales/${lang}/search.json`),
  language: readJson<Tree>(`src/i18n/locales/${lang}/language.json`),
  status: readJson<Tree>(`src/i18n/locales/${lang}/status.json`),
  names: readJson<{ group: Record<string, string>; element: Record<string, string> }>(
    `src/i18n/locales/${lang}/catalog.json`,
  ),
  meta: readJson<{ code: string; nativeName: string }>(`src/i18n/locales/${lang}/meta.json`),
});
const de = L('de');
const fr = L('fr');
type Material = {
  id: string;
  number: string;
  name: string;
  group: string;
  standard: string;
  sourceId: string;
  designations?: { system: string; value: string }[];
  composition: { element: string; max?: number }[];
};
const catalog = readJson<{
  sources: { id: string; title: string; publisher: string }[];
  materials: Material[];
}>('public/data/catalog.json');
const withDesig = catalog.materials.find((m) => m.designations?.length)!;
const lang = (page: Page) => page.evaluate(() => document.documentElement.lang);
const switcher = (page: Page, l: Lang = 'de') =>
  page.getByRole('group', { name: L(l).language.label });
const open = async (page: Page, hash = '/') => {
  await page.goto(`/#${hash}`);
  await expect(page.locator('main')).toBeVisible();
};
const detailHash = (m: Material) => `/material/${encodeURIComponent(m.id)}`;
const flatten = (o: unknown, prefix = ''): string[] =>
  Object.entries(o as Record<string, unknown>).flatMap(([k, v]) =>
    typeof v === 'object' && v ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

// AK-1: device language decides on first open
const expectations: [string, Lang][] = [
  ['fr', 'fr'],
  ['fr-CH', 'fr'],
  ['fr-BE', 'fr'],
  ['fr-FR', 'fr'],
  ['de-DE', 'de'],
  ['en-US', 'de'],
  ['it-IT', 'de'],
];
for (const [locale, expected] of expectations) {
  test.describe(`device language ${locale}`, () => {
    test.use({ locale });
    test(`US-004/AK-1, AK-5: first open with ${locale} shows ${expected}`, async ({ page }) => {
      await open(page);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(L(expected).overview.title);
      expect(await lang(page)).toBe(expected);
    });
  });
}

test.describe('switching', () => {
  test.use({ locale: 'de-DE' });

  test('US-004/AK-2, AK-5: switching changes all texts without reload; html lang follows both ways', async ({
    page,
  }) => {
    await open(page);
    await page.evaluate(() => Object.assign(window, { __marker: 1 }));
    expect(await lang(page)).toBe('de');
    await switcher(page).getByRole('button', { name: fr.meta.nativeName }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.overview.title);
    expect(await lang(page)).toBe('fr');
    await expect(page.getByLabel(fr.search.term.label, { exact: true })).toBeVisible();
    await expect(page.getByLabel(fr.search.group.label, { exact: true })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __marker: number }).__marker)).toBe(1);
    // none of the German UI texts remains visible
    const body = await page.locator('body').innerText();
    for (const s of [
      de.overview.title,
      de.search.term.label,
      de.search.group.label,
      de.search.all,
    ]) {
      if (!fr.search.all.includes(s) && s !== fr.overview.title)
        expect(body).not.toMatch(new RegExp(`(^|\\W)${s}(\\W|$)`));
    }
    await switcher(page, 'fr').getByRole('button', { name: de.meta.nativeName }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(de.overview.title);
    expect(await lang(page)).toBe('de');
  });

  test('US-004/AK-2: switching on the detail view and error view works without reload', async ({
    page,
  }) => {
    await open(page, detailHash(withDesig));
    await page.evaluate(() => Object.assign(window, { __marker: 1 }));
    await switcher(page).getByRole('button', { name: fr.meta.nativeName }).click();
    await expect(page.getByRole('button', { name: fr.detail.back })).toBeVisible();
    await expect(page.getByRole('heading', { name: fr.detail.composition.heading })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __marker: number }).__marker)).toBe(1);
    await expect(page).toHaveURL(
      new RegExp(encodeURIComponent(withDesig.id).replace(/\./g, '\\.') + '$'),
    );
  });

  test('US-004/AK-3: French overview and detail: group, element names and notice translated; standard data not', async ({
    page,
  }) => {
    await open(page);
    await switcher(page).getByRole('button', { name: fr.meta.nativeName }).click();
    const m = withDesig;
    const item = page.locator(`a[href="#/material/${encodeURIComponent(m.id)}"]`);
    await expect(item).toContainText(fr.names.group[m.group]!);
    await expect(item).toContainText(m.number);
    await expect(item).toContainText(m.name);
    await item.click();
    const main = page.locator('main');
    await expect(main.locator('dt', { hasText: fr.detail.meta.standard })).toBeVisible();
    await expect(main.locator('dd', { hasText: m.standard })).toBeVisible();
    await expect(main.locator('dd', { hasText: fr.names.group[m.group]! })).toBeVisible();
    // designations: system and value are separate dt/dd in the section "equivalents" (US-009/AK-1), not translated
    const region = main.getByRole('region', { name: fr.equivalents.heading, exact: true });
    const rows = await region
      .locator('dl > div')
      .evaluateAll((els) =>
        els.map((el) => [
          el.querySelector('dt')?.textContent?.trim() ?? '',
          el.querySelector('dd')?.textContent?.trim() ?? '',
        ]),
      );
    for (const d of m.designations!)
      expect(
        rows.some(([sys, val]) => sys === d.system && val!.split(', ').includes(d.value)),
        `${d.system} ${d.value}`,
      ).toBe(true);
    await expect(main.getByRole('heading', { name: fr.equivalents.heading })).toBeVisible();
    await expect(main).toContainText(fr.equivalents.note);
    for (const e of m.composition) {
      await expect(
        main.getByRole('cell', { name: fr.names.element[e.element]!, exact: true }),
      ).toBeVisible();
    }
    const src = catalog.sources.find((s) => s.id === m.sourceId)!;
    await expect(main).toContainText(src.title);
    await expect(main).toContainText(src.publisher);
    await expect(main).toContainText(fr.detail.source.disclaimer);
    await expect(main).not.toContainText(de.detail.source.disclaimer);
    await expect(main).not.toContainText(de.names.group[m.group]!);
  });

  test('US-004/AK-3: French element names in overview filter', async ({ page }) => {
    await open(page);
    await switcher(page).getByRole('button', { name: fr.meta.nativeName }).click();
    const symbols = [
      ...new Set(catalog.materials.flatMap((x) => x.composition.map((c) => c.element))),
    ];
    const labels = await page
      .getByLabel(fr.search.element.label, { exact: true })
      .locator('option')
      .allTextContents();
    for (const s of symbols) {
      expect(labels).toContain(
        fr.search.element.option.replace('{symbol}', s).replace('{name}', fr.names.element[s]!),
      );
    }
  });

  test('US-004/AK-4: decimal comma in German and French, also with English device language', async ({
    page,
  }) => {
    const m = catalog.materials.find((x) => x.composition.some((c) => c.max === 0.07))!;
    const idx = m.composition.findIndex((c) => c.max === 0.07);
    await open(page, detailHash(m));
    const cell = () => page.getByRole('table').locator('tbody tr').nth(idx).locator('td').last();
    await expect(cell()).toContainText('≤ 0,07');
    await switcher(page).getByRole('button', { name: fr.meta.nativeName }).click();
    await expect(cell()).toContainText('≤ 0,07');
    expect(await cell().innerText()).not.toContain('0.07');
  });

  test('US-004/AK-4: hit count is formatted in app language', async ({ page }) => {
    await open(page);
    const n = catalog.materials.length;
    await switcher(page).getByRole('button', { name: fr.meta.nativeName }).click();
    const rule = new Intl.PluralRules('fr').select(n);
    await expect(page.getByTestId('result-count')).toHaveText(
      fr.search[`count_${rule}`].replace('{n}', new Intl.NumberFormat('fr').format(n)),
    );
  });

  test('US-004/AK-7: choice survives reload and a new page in the same context', async ({
    page,
  }) => {
    await open(page);
    await switcher(page).getByRole('button', { name: fr.meta.nativeName }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.overview.title);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.overview.title);
    expect(await lang(page)).toBe('fr');
    const second = await page.context().newPage();
    await second.goto('/');
    await expect(second.getByRole('heading', { level: 1 })).toHaveText(fr.overview.title);
    expect(await lang(second)).toBe('fr');
    // and back to German, persisted although the device says German
    await switcher(second, 'fr').getByRole('button', { name: de.meta.nativeName }).click();
    await second.reload();
    await expect(second.getByRole('heading', { level: 1 })).toHaveText(de.overview.title);
  });

  test('US-004/AK-8: unusable storage does not block switching and shows no error', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript(() => {
      const fail = () => {
        throw new DOMException('blocked', 'SecurityError');
      };
      Storage.prototype.setItem = fail;
      Storage.prototype.getItem = fail;
    });
    await open(page);
    await switcher(page).getByRole('button', { name: fr.meta.nativeName }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.overview.title);
    expect(await lang(page)).toBe('fr');
    await expect(page.getByRole('alert')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('US-004/AK-8: full storage (quota) does not block switching', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError');
      };
    });
    await open(page);
    await switcher(page).getByRole('button', { name: fr.meta.nativeName }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.overview.title);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});

test.describe('unknown stored value', () => {
  for (const [locale, expected] of [
    ['fr-CH', 'fr'],
    ['de-DE', 'de'],
    ['en-US', 'de'],
  ] as [string, Lang][]) {
    test(`US-004/AK-9: unknown stored value with device ${locale} follows the device rule`, async ({
      browser,
    }, testInfo) => {
      const ctx = await browser.newContext({ baseURL: testInfo.project.use.baseURL, locale });
      const page = await ctx.newPage();
      await page.goto('/');
      // learn the storage key from the app itself: switch to the language opposite to the expected one
      const other: Lang = expected === 'fr' ? 'de' : 'fr';
      await switcher(page, expected)
        .getByRole('button', { name: L(other).meta.nativeName })
        .click();
      const key = await page.evaluate(
        (v) => Object.keys(localStorage).find((k) => localStorage.getItem(k) === v),
        other,
      );
      expect(key, 'storage key of the language choice').toBeDefined();
      await page.evaluate((k) => localStorage.setItem(k, 'klingon'), key!);
      await page.reload();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(L(expected).overview.title);
      expect(await lang(page)).toBe(expected);
      await ctx.close();
    });
  }
});

test.describe('device language en-US (number format follows the app language)', () => {
  test.use({ locale: 'en-US' });
  for (const l of ['de', 'fr'] as const) {
    test(`US-004/AK-4: app ${l} with English device shows decimal comma`, async ({ page }) => {
      const m = catalog.materials.find((x) => x.composition.some((c) => c.max === 0.07))!;
      const idx = m.composition.findIndex((c) => c.max === 0.07);
      await open(page, detailHash(m));
      if (l === 'fr')
        await switcher(page).getByRole('button', { name: fr.meta.nativeName }).click();
      const cell = page.getByRole('table').locator('tbody tr').nth(idx).locator('td').last();
      await expect(cell).toContainText('≤ 0,07');
      expect(await cell.innerText()).not.toContain('0.07');
    });
  }
});

test.describe('completeness', () => {
  test('US-004/AK-6: every German key exists in French and vice versa (locale files)', () => {
    for (const ns of NAMESPACES) {
      const a = flatten(readJson(`src/i18n/locales/de/${ns}`)).sort();
      const b = flatten(readJson(`src/i18n/locales/fr/${ns}`)).sort();
      expect(b, ns).toEqual(a);
    }
  });
});

test.describe('switcher on every view (AK-10)', () => {
  for (const l of ['de', 'fr'] as const) {
    test.describe(l, () => {
      test.use({ locale: l === 'fr' ? 'fr-CH' : 'de-DE' });

      const views: [string, (page: Page) => Promise<void>][] = [
        ['overview', (p) => open(p)],
        ['detail', (p) => open(p, detailHash(withDesig))],
        ['not found', (p) => open(p, '/material/unknown-xyz')],
        [
          'no hits',
          async (p) => {
            await open(p);
            await p.getByLabel(L(l).search.term.label, { exact: true }).fill('zzzz');
          },
        ],
        [
          'catalog error',
          async (p) => {
            await failCatalog(p, 'http');
            await open(p);
            await expect(p.getByRole('alert')).toBeVisible();
          },
        ],
      ];
      for (const [name, go] of views) {
        test(`US-004/AK-10: switcher reachable, named and >= 44 px on ${name} (${l})`, async ({
          page,
        }) => {
          await go(page);
          const group = switcher(page, l);
          await expect(group).toBeVisible();
          for (const code of ['de', 'fr'] as const) {
            const btn = group.getByRole('button', { name: L(code).meta.nativeName });
            await expect(btn).toBeVisible();
            const box = (await btn.boundingBox())!;
            expect(box.width).toBeGreaterThanOrEqual(43.5);
            expect(box.height).toBeGreaterThanOrEqual(43.5);
          }
          await expect(group.locator('[aria-pressed="true"]')).toHaveText(L(l).meta.nativeName);
        });
      }

      for (const colorScheme of ['light', 'dark'] as const) {
        test(`US-004/AK-10: no a11y violations incl. switcher (${l}, ${colorScheme})`, async ({
          page,
        }) => {
          await page.emulateMedia({ colorScheme });
          await open(page);
          await expect(page.locator('main a').first()).toBeVisible();
          await expectNoA11yViolations(page);
        });
      }

      for (const width of [320, 375, 430]) {
        test(`US-004/AK-10: switcher touch geometry at ${width} px (${l})`, async ({ page }) => {
          await page.setViewportSize({ width, height: 800 });
          await open(page);
          await expectTouchTargets(page);
        });
      }
    });
  }
});
