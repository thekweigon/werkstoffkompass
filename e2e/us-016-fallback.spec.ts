import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations } from './support/a11y';
import { serveCatalog } from './support/catalog';

// Task US-016/T2: acceptance tests with the untranslated catalog fixture (read-only).
// Expectations are derived from the fixture and the locale files, not hard-coded.
type Lang = 'de' | 'fr';
interface Catalog {
  groups: { id: string; order: number }[];
  materials: {
    id: string;
    number: string;
    group: string;
    composition: { element: string }[];
  }[];
}
const readText = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');
const readJson = <T>(file: string): T => JSON.parse(readText(file)) as T;

const fixtureText = readText('src/test/fixtures/untranslated.catalog.json');
const fixture = JSON.parse(fixtureText) as Catalog;
const names = (lang: Lang) =>
  readJson<{ group: Record<string, string>; element: Record<string, string> }>(
    `src/i18n/locales/${lang}/catalog.json`,
  );
const search = (lang: Lang) =>
  readJson<{ element: { option: string }; all: string }>(`src/i18n/locales/${lang}/search.json`);

// Unknown group / element = those without a text in any locale (derived, not hard-coded).
const known = (id: string, kind: 'group' | 'element') =>
  names('de')[kind][id] !== undefined || names('fr')[kind][id] !== undefined;
const unknownGroup = fixture.groups.find((g) => !known(g.id, 'group'))!;
const unknownMaterial = fixture.materials.find((m) => m.group === unknownGroup.id)!;
const unknownElement = unknownMaterial.composition
  .map((c) => c.element)
  .find((e) => !known(e, 'element'))!;
const knownMaterial = fixture.materials.find((m) => m.group !== unknownGroup.id)!;

const FORBIDDEN = [/\bgroup\./, /\belement\./, /undefined/, /\bnull\b/, /\[object/];
const detailHash = (id: string) => `/#/material/${encodeURIComponent(id)}`;

async function openWith(page: Page, hash: string, lang: Lang, json = fixtureText) {
  await serveCatalog(page, json);
  await page.goto(hash);
  if (lang === 'fr') {
    // pin the language via the preference set by the switcher UI
    await page.getByRole('group').getByRole('button', { name: 'Français' }).click();
  }
  await expect(page.locator('main')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  // Wait for the catalog: `main` exists while loading, and the stored-catalog read (US-006) adds a step.
  if (hash === '/#/') await expect(page.locator('main li').first()).toBeVisible();
}

async function expectNoKeys(page: Page, where: string) {
  const body = await page.locator('body').innerText();
  for (const re of FORBIDDEN) expect(body, `${where}: ${re}`).not.toMatch(re);
  // attributes users or assistive tech read (option values are keys by design and excluded)
  const labels = await page.evaluate(() =>
    Array.from(document.querySelectorAll('[aria-label],[title],[alt]')).map(
      (e) => `${e.getAttribute('aria-label') ?? ''} ${e.getAttribute('title') ?? ''}`,
    ),
  );
  for (const re of FORBIDDEN) expect(labels.join('\n'), `${where} (attrs): ${re}`).not.toMatch(re);
}

for (const lang of ['de', 'fr'] as const) {
  test.describe(`fallback in ${lang}`, () => {
    test.use({ locale: lang === 'fr' ? 'fr-CH' : 'de-DE' });

    test(`US-016/AK-2, US-016/AK-5: overview shows group id, no key (${lang})`, async ({
      page,
    }) => {
      await openWith(page, '/#/', lang);
      const item = page.locator(`a[href="#/material/${encodeURIComponent(unknownMaterial.id)}"]`);
      await expect(item).toContainText(unknownGroup.id);
      await expect(item).toContainText(unknownMaterial.number);
      await expectNoKeys(page, `overview ${lang}`);
      // known group is still translated
      const other = page.locator(`a[href="#/material/${encodeURIComponent(knownMaterial.id)}"]`);
      await expect(other).toContainText(names(lang).group[knownMaterial.group]!);
    });

    test(`US-016/AK-2, US-016/AK-5, US-016/AK-7: group filter lists id, stays in catalog order and filters (${lang})`, async ({
      page,
    }) => {
      await openWith(page, '/#/', lang);
      const select = page.locator('select').first();
      const texts = (await select.locator('option').allTextContents()).slice(1);
      const expected = [...fixture.groups]
        .sort((a, b) => a.order - b.order)
        .filter((g) => fixture.materials.some((m) => m.group === g.id))
        .map((g) => names(lang).group[g.id] ?? g.id);
      expect(texts).toEqual(expected);
      expect(texts).toContain(unknownGroup.id);
      expect(
        await select.locator('option').evaluateAll((o) => o.map((x) => x.textContent)),
      ).not.toEqual(expect.arrayContaining([expect.stringMatching(/group\./)]));
      await select.selectOption({ value: unknownGroup.id });
      const expectedCount = fixture.materials.filter((m) => m.group === unknownGroup.id).length;
      await expect(page.locator('main li')).toHaveCount(expectedCount);
      await expect(
        page.locator(`a[href="#/material/${encodeURIComponent(unknownMaterial.id)}"]`),
      ).toBeVisible();
      await expectNoKeys(page, `group filter ${lang}`);
    });

    test(`US-016/AK-4, US-016/AK-5, US-016/AK-7: element filter shows symbol, sorted by symbol, filters (${lang})`, async ({
      page,
    }) => {
      await openWith(page, '/#/', lang);
      const select = page.locator('select').nth(1);
      const options = await select
        .locator('option')
        .evaluateAll((o) =>
          o.map((x) => ({ value: (x as HTMLOptionElement).value, text: x.textContent ?? '' })),
        );
      const symbols = options.slice(1).map((o) => o.value);
      const sorted = [...symbols].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      expect(symbols).toEqual(sorted);
      expect(symbols).toContain(unknownElement);
      const unknownOpt = options.find((o) => o.value === unknownElement)!;
      // never the bare key; either the symbol alone in the name slot or a localized pattern with the symbol
      expect(unknownOpt.text).toBe(
        search(lang)
          .element.option.replace('{symbol}', unknownElement)
          .replace('{name}', unknownElement),
      );
      for (const o of options) for (const re of FORBIDDEN) expect(o.text).not.toMatch(re);
      // known elements keep the localized name
      const cr = options.find((o) => o.value === 'Cr')!;
      expect(cr.text).toContain(names(lang).element['Cr']!);
      // selection filters
      await select.selectOption({ value: unknownElement });
      const expectedIds = fixture.materials
        .filter((m) => m.composition.some((c) => c.element === unknownElement))
        .map((m) => m.id);
      await expect(page.locator('main li')).toHaveCount(expectedIds.length);
      for (const id of expectedIds)
        await expect(page.locator(`a[href="#/material/${encodeURIComponent(id)}"]`)).toBeVisible();
      await expectNoKeys(page, `element filter ${lang}`);
    });

    test(`US-016/AK-2, US-016/AK-4, US-016/AK-5: detail shows group id and element symbol, no key (${lang})`, async ({
      page,
    }) => {
      await openWith(page, detailHash(unknownMaterial.id), lang);
      const main = page.locator('main');
      await expect(main.getByRole('table')).toBeVisible();
      // group in metadata
      await expect(main.locator('dd', { hasText: unknownGroup.id })).toBeVisible();
      // element row: symbol header cell plus name cell showing the symbol again
      const row = main
        .getByRole('row')
        .filter({ has: page.getByRole('rowheader', { name: unknownElement, exact: true }) });
      await expect(row).toHaveCount(1);
      await expect(row.getByRole('cell').first()).toHaveText(unknownElement);
      // a known element is translated
      const known1 = unknownMaterial.composition.find((c) => known(c.element, 'element'))!;
      await expect(
        main.getByRole('cell', { name: names(lang).element[known1.element]!, exact: true }),
      ).toBeVisible();
      await expectNoKeys(page, `detail ${lang}`);
    });

    test(`US-016/AK-6: proper-name fallbacks carry no foreign lang attribute (${lang})`, async ({
      page,
    }) => {
      // Identifier/symbol fallback is a proper name, not German text: no lang="de" must be set in FR.
      await openWith(page, detailHash(unknownMaterial.id), lang);
      await expect(page.locator('main').getByRole('table')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      if (lang === 'fr') {
        await expect(page.locator('main [lang="de"]')).toHaveCount(0);
      }
    });

    for (const colorScheme of ['light', 'dark'] as const) {
      test(`US-016/AK-5: no a11y violations in overview, filters and detail (${lang}, ${colorScheme})`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme });
        await openWith(page, '/#/', lang);
        await expect(page.locator('main li').first()).toBeVisible();
        await expectNoA11yViolations(page);
        await page.locator('select').first().selectOption({ value: unknownGroup.id });
        await expectNoA11yViolations(page);
        await page.goto(detailHash(unknownMaterial.id));
        await expect(page.getByRole('table')).toBeVisible();
        await expectNoA11yViolations(page);
      });
    }
  });
}

test.describe('US-016/AK-5: language switch walks all views without keys', () => {
  test.use({ locale: 'de-DE' });
  test('US-016/AK-5: DE -> FR on overview and detail keeps readable names', async ({ page }) => {
    await openWith(page, '/#/', 'de');
    await expectNoKeys(page, 'overview de');
    await page.getByRole('group').getByRole('button', { name: 'Français' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expectNoKeys(page, 'overview fr');
    await page.locator(`a[href="#/material/${encodeURIComponent(unknownMaterial.id)}"]`).click();
    await expect(page.getByRole('table')).toBeVisible();
    await expectNoKeys(page, 'detail fr');
    await expect(page.locator('main dd', { hasText: unknownGroup.id })).toBeVisible();
  });
});

// AK-1, AK-3, AK-6 (German fallback in FR with lang="de"): the fixture cannot trigger it because the
// French locale is complete (checked by stage 25). The bundled French text is therefore removed on
// the fly from the built JavaScript, so that the real app renders the German fallback.
test.describe('US-016/AK-1, US-016/AK-3, US-016/AK-6, US-016/AK-7: German fallback in French view', () => {
  test.use({ locale: 'fr-CH' });
  const group = 'aluminium';
  const element = 'Cr';
  const frGroup = names('fr').group[group]!;
  const frElement = names('fr').element[element]!;

  // All literal spellings of a text as the bundler may emit it: raw or \uXXXX-escaped non-ASCII
  // characters, in double, single or backtick quotes (derived from the locale file, not hard-coded).
  function literalVariants(text: string): string[] {
    const ascii = text.replace(
      /\P{ASCII}/gu,
      (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`,
    );
    const out = new Set<string>();
    for (const t of [text, ascii]) {
      for (const q of ['"', "'", '`']) out.add(q + t.split(q).join(`\\${q}`) + q);
    }
    return [...out];
  }

  /** Removes the French texts from the built bundle; returns the replacement count per text. */
  async function stripFrench(page: Page) {
    const counts = new Map<string, number>([
      [frGroup, 0],
      [frElement, 0],
    ]);
    await page.route('**/*.js', async (route) => {
      const res = await route.fetch();
      let body = await res.text();
      for (const text of counts.keys()) {
        for (const literal of literalVariants(text)) {
          const parts = body.split(literal);
          if (parts.length > 1) {
            counts.set(text, counts.get(text)! + parts.length - 1);
            body = parts.join('void 0');
          }
        }
      }
      await route.fulfill({ response: res, body });
    });
    return counts;
  }

  test('US-016/AK-1, US-016/AK-3, US-016/AK-6: German names with lang="de" in overview, filter, detail', async ({
    page,
  }) => {
    const counts = await stripFrench(page);
    await openWith(page, '/#/', 'fr');
    // Setup guard: without the patch the fallback is not exercised, so fail loudly instead of skipping.
    for (const [text, n] of counts) {
      expect(
        n,
        `Setup error (not a product result): French text "${text}" not found in the built JavaScript; the German fallback cannot be provoked. Adapt literalVariants() to the bundle format.`,
      ).toBeGreaterThan(0);
    }
    const deGroup = names('de').group[group]!;
    const deElement = names('de').element[element]!;
    const mat = fixture.materials.find(
      (m) => m.group === group && m.composition.some((c) => c.element === element),
    )!;
    const item = page.locator(`a[href="#/material/${encodeURIComponent(mat.id)}"]`);
    await expect(item.locator('[lang="de"]', { hasText: deGroup })).toBeVisible();
    // filters
    const groupOpt = page.locator('select').first().locator(`option[value="${group}"]`);
    await expect(groupOpt).toHaveText(deGroup);
    await expect(groupOpt).toHaveAttribute('lang', 'de');
    const elOpt = page.locator('select').nth(1).locator(`option[value="${element}"]`);
    await expect(elOpt).toHaveText(
      search('fr').element.option.replace('{symbol}', element).replace('{name}', deElement),
    );
    await expect(elOpt).toHaveAttribute('lang', 'de');
    // AK-7: still sorted by symbol and operable
    const symbols = (
      await page
        .locator('select')
        .nth(1)
        .locator('option')
        .evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value))
    ).slice(1);
    expect(symbols).toEqual([...symbols].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
    await page.locator('select').nth(1).selectOption({ value: element });
    await expect(page.locator('main li').first()).toBeVisible();
    // detail
    await page.goto(detailHash(mat.id));
    await expect(page.locator('main dd [lang="de"]', { hasText: deGroup })).toBeVisible();
    await expect(page.locator('main td [lang="de"]', { hasText: deElement })).toBeVisible();
    // the surrounding page stays French
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expectNoKeys(page, 'detail fr fallback');
    await expectNoA11yViolations(page);
  });
});
