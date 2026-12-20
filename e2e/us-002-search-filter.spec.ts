import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations } from './support/a11y';
import { expectTouchTargets } from './support/touch-targets';

// Task US-002/T2: acceptance tests against the delivered catalog; expectations derive from catalog and locale files.
// Locale files are nested string trees; Tree & string lets tests index them like the app does.
interface Tree {
  [key: string]: Tree & string;
}
function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8')) as T;
}
type Material = {
  id: string;
  number: string;
  name: string;
  group: string;
  designations?: { system: string; value: string }[];
  composition: { element: string }[];
};
const catalog = readJson<{ groups: { id: string; order: number }[]; materials: Material[] }>(
  'public/data/catalog.json',
);
const all = catalog.materials;

type Lang = 'de' | 'fr';
const texts = (lang: Lang) => ({
  search: readJson<Tree>(`src/i18n/locales/${lang}/search.json`),
  names: readJson<{ group: Record<string, string>; element: Record<string, string> }>(
    `src/i18n/locales/${lang}/catalog.json`,
  ),
});
const de = texts('de');

// Independent re-statement of AK-2: ignore case, whitespace, dots and hyphens.
const norm = (s: string) => s.toLowerCase().replace(/[\s.-]/g, '');
// Independent re-statement of AK-12: digit first, only digits/dots/spaces, at least one dot.
const isNumberSpelling = (term: string) => /^\d[\d. ]*$/.test(term.trim()) && term.includes('.');
function expectedByTerm(term: string, pool = all): Material[] {
  const n = norm(term);
  if (n === '') return pool;
  if (isNumberSpelling(term)) return pool.filter((m) => norm(m.number).startsWith(n));
  return pool.filter((m) =>
    [m.number, m.name, ...(m.designations ?? []).map((d) => d.value)].some((c) =>
      norm(c).includes(n),
    ),
  );
}
const hrefOf = (m: Material) => `#/material/${encodeURIComponent(m.id)}`;

const links = (page: Page) => page.locator('main a[href^="#/material/"]');
const searchInput = (page: Page, lang: Lang = 'de') =>
  page.getByLabel(texts(lang).search.term.label, { exact: true });
const groupSelect = (page: Page, lang: Lang = 'de') =>
  page.getByLabel(texts(lang).search.group.label, { exact: true });
const elementSelect = (page: Page, lang: Lang = 'de') =>
  page.getByLabel(texts(lang).search.element.label, { exact: true });
const liveRegion = (page: Page) => page.getByTestId('result-count');

async function expectList(page: Page, expected: Material[]) {
  await expect
    .poll(async () =>
      (await links(page).evaluateAll((els) => els.map((e) => e.getAttribute('href')))).sort(),
    )
    .toEqual(expected.map(hrefOf).sort());
}
function countText(n: number, lang: Lang = 'de') {
  const rule = new Intl.PluralRules(lang).select(n);
  return texts(lang).search[`count_${rule}`].replace('{n}', new Intl.NumberFormat(lang).format(n));
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expectList(page, all);
});

test.describe('search (US-002)', () => {
  test('US-002/AK-1: number, short name and designation match as substring', async ({ page }) => {
    const withDesig = all.find((m) => m.designations?.length)!;
    const terms = ['1.43', 'S235', 'cr', withDesig.designations![0]!.value, 'zzz-nothing'];
    for (const term of terms) {
      await searchInput(page).fill(term);
      await expectList(page, expectedByTerm(term));
    }
    // a designation value must find its material
    await searchInput(page).fill(withDesig.designations![0]!.value);
    await expect(page.locator(`a[href="${hrefOf(withDesig)}"]`)).toHaveCount(1);
  });

  test('US-002/AK-1: a term that only occurs elsewhere (group name) does not match', async ({
    page,
  }) => {
    await searchInput(page).fill('Nichtrostende');
    await expectList(page, expectedByTerm('Nichtrostende'));
  });

  test('US-002/AK-2: spelling variants give the same hits as the standard spelling', async ({
    page,
  }) => {
    const hyphenName = all.find((m) => /[A-Za-z]\d+-\d+/.test(m.name))!;
    const dotted = all.find((m) => m.number.includes('.'))!;
    const pairs: [string, string][] = [
      [dotted.number, dotted.number.replace('.', '')],
      [hyphenName.name, hyphenName.name.toLowerCase().replace(/-/g, '')],
      ['X5CrNi18-10', 'x5crni1810'],
      ['1.4301', ' 1 4301 '],
      ['1.4301', '1-4301'],
      ['X5CrNi18-10', 'X5 Cr Ni 18.10'],
    ];
    for (const [standard, variant] of pairs) {
      await searchInput(page).fill(standard);
      const expected = expectedByTerm(standard);
      expect(expected.length, `precondition ${standard}`).toBeGreaterThan(0);
      await expectList(page, expected);
      await searchInput(page).fill(variant);
      await expectList(page, expected);
    }
  });

  test('US-002/AK-12: "1.4" lists only numbers starting 1.4, none via a designation; count announced', async ({
    page,
  }) => {
    // a material that the old substring rule would have found via a designation (derived from data)
    const viaDesignation = all.find(
      (m) =>
        !norm(m.number).startsWith('14') &&
        (m.designations ?? []).some((d) => norm(d.value).includes('14')),
    )!;
    expect(viaDesignation).toBeDefined();
    await searchInput(page).fill('1.4');
    const expected = all.filter((m) => m.number.startsWith('1.4'));
    expect(expected.length).toBeGreaterThan(0);
    expect(expected).not.toContain(viaDesignation);
    await expectList(page, expected);
    await expect(page.locator(`a[href="${hrefOf(viaDesignation)}"]`)).toHaveCount(0);
    await expect(liveRegion(page)).toHaveText(countText(expected.length));
    // AK-13: without dot the designation hit remains
    await searchInput(page).fill('14');
    await expectList(page, expectedByTerm('14'));
    await expect(page.locator(`a[href="${hrefOf(viaDesignation)}"]`)).toHaveCount(1);
  });

  test('US-002/AK-15: "1.9" shows no hits and reset; norm system filter is ANDed', async ({
    page,
  }) => {
    await searchInput(page).fill('1.9');
    expect(expectedByTerm('1.9')).toHaveLength(0);
    await expect(liveRegion(page)).toHaveText(countText(0));
    await expect(page.getByText(de.search.none.title, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: de.search.none.reset }).click();
    await expectList(page, all);

    const system = expectedByTerm('1.4').flatMap((m) => m.designations ?? [])[0]!.system;
    await searchInput(page).fill('1.4');
    await page.getByLabel(de.search.system.label, { exact: true }).selectOption(system);
    const expected = expectedByTerm('1.4').filter((m) =>
      (m.designations ?? []).some((d) => d.system === system),
    );
    await expectList(page, expected);
    await expect(liveRegion(page)).toHaveText(countText(expected.length));
  });

  test('US-002/AK-3: group filter shows only that group, one by one', async ({ page }) => {
    for (const g of catalog.groups) {
      await groupSelect(page).selectOption({ label: de.names.group[g.id]! });
      await expectList(
        page,
        all.filter((m) => m.group === g.id),
      );
    }
  });

  test('US-002/AK-4: element filter shows materials listing that element', async ({ page }) => {
    const elements = [...new Set(all.flatMap((m) => m.composition.map((c) => c.element)))];
    for (const el of elements) {
      await elementSelect(page).selectOption(el);
      await expectList(
        page,
        all.filter((m) => m.composition.some((c) => c.element === el)),
      );
    }
  });

  test('US-002/AK-5: search, group and element combine with AND', async ({ page }) => {
    const g = 'stainless-steel';
    await searchInput(page).fill('1.4');
    await groupSelect(page).selectOption(g);
    await elementSelect(page).selectOption('Mo');
    const expected = expectedByTerm('1.4').filter(
      (m) => m.group === g && m.composition.some((c) => c.element === 'Mo'),
    );
    expect(expected.length).toBeGreaterThan(0);
    expect(expected.length).toBeLessThan(all.length);
    await expectList(page, expected);
  });

  test('US-002/AK-6: no hits shows hint; one action resets search and filters', async ({
    page,
  }) => {
    await searchInput(page).fill('zzzz');
    await groupSelect(page).selectOption('steel');
    await elementSelect(page).selectOption('Ni');
    await expect(page.getByText(de.search.none.title, { exact: true })).toBeVisible();
    await expect(links(page)).toHaveCount(0);
    await page.getByRole('button', { name: de.search.none.reset }).click();
    await expectList(page, all);
    await expect(searchInput(page)).toHaveValue('');
    await expect(groupSelect(page)).toHaveValue('');
    await expect(elementSelect(page)).toHaveValue('');
  });

  test('US-002/AK-6: empty result from filters alone also offers reset', async ({ page }) => {
    // find a group/element combination without hits, derived from the data
    const elements = [...new Set(all.flatMap((m) => m.composition.map((c) => c.element)))];
    const combo = catalog.groups
      .flatMap((g) => elements.map((e) => [g.id, e] as const))
      .find(
        ([g, e]) => !all.some((m) => m.group === g && m.composition.some((c) => c.element === e)),
      );
    test.skip(!combo, 'catalog has no empty group/element combination');
    await groupSelect(page).selectOption(combo![0]);
    await elementSelect(page).selectOption(combo![1]);
    await expect(page.getByText(de.search.none.title, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: de.search.none.reset }).click();
    await expectList(page, all);
  });

  test('US-002/AK-7: live region announces the hit count, also for 0 and 1', async ({ page }) => {
    const live = liveRegion(page);
    await expect(live).toHaveAttribute('aria-live', /polite|assertive/);
    await expect(live).toHaveText(countText(all.length));
    await searchInput(page).fill('x5crni1810');
    await expect(live).toHaveText(countText(expectedByTerm('x5crni1810').length));
    await searchInput(page).fill('zzzz');
    await expect(live).toHaveText(countText(0));
    const single = all[0]!;
    await searchInput(page).fill(single.number);
    await expect(live).toHaveText(countText(expectedByTerm(single.number).length));
    await groupSelect(page).selectOption('aluminium');
    await expect(live).toHaveText(
      countText(expectedByTerm(single.number).filter((m) => m.group === 'aluminium').length),
    );
  });

  test('US-002/AK-8: empty or whitespace-only term does not restrict', async ({ page }) => {
    await searchInput(page).fill('   ');
    await expectList(page, all);
    await groupSelect(page).selectOption('steel');
    await searchInput(page).fill('  ');
    await expectList(
      page,
      all.filter((m) => m.group === 'steel'),
    );
    await searchInput(page).fill(' . - ');
    await expectList(
      page,
      all.filter((m) => m.group === 'steel'),
    );
  });

  test('US-002/AK-9: clearing term and filters one by one widens the list again', async ({
    page,
  }) => {
    await searchInput(page).fill('1.4');
    await groupSelect(page).selectOption('stainless-steel');
    await elementSelect(page).selectOption('Mo');
    const base = expectedByTerm('1.4');
    const both = base.filter((m) => m.group === 'stainless-steel');
    await groupSelect(page).selectOption('');
    await expectList(
      page,
      base.filter((m) => m.composition.some((c) => c.element === 'Mo')),
    );
    await groupSelect(page).selectOption('stainless-steel');
    await elementSelect(page).selectOption('');
    await expectList(page, both);
    await page.getByRole('button', { name: de.search.term.clear }).click();
    await expectList(
      page,
      all.filter((m) => m.group === 'stainless-steel'),
    );
    await groupSelect(page).selectOption('');
    await expectList(page, all);
  });

  test('US-002/AK-10: updates without page change (no navigation, no reload)', async ({ page }) => {
    await page.evaluate(() => Object.assign(window, { __marker: 1 }));
    const path = new URL(page.url()).pathname;
    await searchInput(page).fill('1.4301');
    await groupSelect(page).selectOption('stainless-steel');
    await expect(links(page)).not.toHaveCount(all.length);
    expect(await page.evaluate(() => (window as unknown as { __marker: number }).__marker)).toBe(1);
    expect(new URL(page.url()).pathname).toBe(path);
  });

  test('US-002/AK-10: controls have visible labels', async ({ page }) => {
    for (const label of [de.search.term.label, de.search.group.label, de.search.element.label]) {
      await expect(page.locator('label', { hasText: label }).first()).toBeVisible();
    }
  });

  test('US-002/AK-11: filter options are exactly the values in the catalog, localized', async ({
    page,
  }) => {
    for (const lang of ['de', 'fr'] as const) {
      if (lang === 'fr') await page.getByRole('button', { name: 'Français' }).click();
      const t = texts(lang);
      const usedGroups = catalog.groups
        .filter((g) => all.some((m) => m.group === g.id))
        .map((g) => t.names.group[g.id]!);
      const groupOptions = await groupSelect(page, lang).locator('option').allTextContents();
      expect(groupOptions.slice(1).sort()).toEqual(usedGroups.sort());
      expect(groupOptions[0]).toBe(t.search.all);

      const used = [...new Set(all.flatMap((m) => m.composition.map((c) => c.element)))];
      const elOptions = await elementSelect(page, lang).locator('option').allTextContents();
      expect(elOptions.slice(1).sort()).toEqual(
        used
          .map((s) =>
            t.search.element.option.replace('{symbol}', s).replace('{name}', t.names.element[s]!),
          )
          .sort(),
      );
    }
  });
});

for (const lang of ['de', 'fr'] as const) {
  test.describe(`search area quality (${lang})`, () => {
    test.use({ locale: lang === 'fr' ? 'fr-CH' : 'de-DE' });

    for (const colorScheme of ['light', 'dark'] as const) {
      test(`US-002/AK-10: no a11y violations (${lang}, ${colorScheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await page.goto('/');
        await expect(links(page).first()).toBeVisible();
        await expectNoA11yViolations(page);
        await searchInput(page, lang).fill('zzzz');
        await expect(
          page.getByRole('button', { name: texts(lang).search.none.reset }),
        ).toBeVisible();
        await expectNoA11yViolations(page);
      });
    }

    for (const width of [320, 375, 430]) {
      test(`US-002/AK-10: touch targets at ${width} px (${lang})`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/');
        await searchInput(page, lang).fill('x');
        await expect(links(page).first()).toBeVisible();
        await expectTouchTargets(page);
        await searchInput(page, lang).fill('zzzz');
        await expect(
          page.getByRole('button', { name: texts(lang).search.none.reset }),
        ).toBeVisible();
        await expectTouchTargets(page);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }
  });
}
