import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { forceWideFont } from './support/wide-font';

// US-003/AK-1 (general data), AK-2 (composition table) and US-004/AK-2 (French texts):
// at 390 px (and in the table also at 320 px) no word may be broken inside the word while it would fit on a line of its own.
// Expectations derive from locale files and the delivered catalog.
function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8')) as T;
}
type Material = {
  id: string;
  composition: { element: string; min?: number; max?: number }[];
};
const catalog = readJson<{ materials: Material[] }>('public/data/catalog.json');
const detailUrl = (m: Material) => `/#/material/${encodeURIComponent(m.id)}`;

/** Words (split at whitespace and hyphens) inside the given containers that span more than one line. */
async function brokenWords(page: Page, selector: string): Promise<string[]> {
  return page.evaluate((sel) => {
    const broken: string[] = [];
    for (const root of document.querySelectorAll(sel)) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent ?? '';
        for (const match of text.matchAll(/[^\s-]+/g)) {
          const range = document.createRange();
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
          if (lines.size > 1) broken.push(match[0]);
        }
      }
    }
    return broken;
  }, selector);
}

/** Sets the root font size in percent (e.g. 200 for text enlarged to 200 %). */
async function setTextSize(page: Page, percent: number): Promise<void> {
  await page.evaluate((pct) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`html { font-size: ${pct}% !important; }`);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }, percent);
}

/** Right edge (px) of the widest of the given elements; must stay inside the viewport. */
function rightEdge(page: Page, selector: string): Promise<number> {
  return page.evaluate(
    (sel) =>
      Math.max(...[...document.querySelectorAll(sel)].map((e) => e.getBoundingClientRect().right)),
    selector,
  );
}

for (const [lang, locale] of [
  ['de', 'de-DE'],
  ['fr', 'fr-FR'],
  ['en', 'en-US'],
] as const) {
  test.describe(`word wrap (${lang})`, () => {
    test.use({ locale });
    const names = readJson<{ element: Record<string, string> }>(
      `src/i18n/locales/${lang}/catalog.json`,
    ).element;
    // Representative materials for the size matrix, derived from data: the most elements and the longest element name.
    const longestName = (m: Material) =>
      Math.max(...m.composition.map((e) => names[e.element]!.length));
    const mostElements = [...catalog.materials].sort(
      (a, b) => b.composition.length - a.composition.length,
    )[0]!;
    const longestNames = [...catalog.materials].sort((a, b) => longestName(b) - longestName(a))[0]!;

    for (const m of catalog.materials) {
      test(`US-003/AK-1, AK-2 and US-004/AK-2: ${m.id} has no word broken inside the word at 390 px (${lang})`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(detailUrl(m));
        await expect(page.getByRole('table')).toBeVisible();
        const cells = await page
          .getByRole('table')
          .locator('tbody td:nth-child(2)')
          .allInnerTexts();
        expect(cells.map((c) => c.trim())).toEqual(m.composition.map((e) => names[e.element]));
        expect(await brokenWords(page, 'table'), `${m.id} table`).toEqual([]);
        expect(await brokenWords(page, 'main dl'), `${m.id} general data`).toEqual([]);
      });

      test(`US-003/AK-2, AK-10: ${m.id} name column takes the element names unbroken at 320 px (${lang})`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 320, height: 800 });
        await page.goto(detailUrl(m));
        await expect(page.getByRole('table')).toBeVisible();
        expect(await brokenWords(page, 'tbody td:nth-child(2)'), `${m.id} names`).toEqual([]);
      });
    }

    // US-003/AK-2 (presentation): the longest range in the catalog stays on one line at 390 px and normal text size,
    // also at 320 px; the cell is no taller than a single-line cell of the same table.
    const rangeLen = (e: Material['composition'][number]) =>
      e.min !== undefined && e.max !== undefined ? `${e.min}${e.max}`.length : 0;
    const withLongestRange = [...catalog.materials].sort(
      (a, b) => Math.max(...b.composition.map(rangeLen)) - Math.max(...a.composition.map(rangeLen)),
    )[0]!;
    const longestRangeIdx = withLongestRange.composition.reduce(
      (best, e, i, all) => (rangeLen(e) > rangeLen(all[best]!) ? i : best),
      0,
    );
    for (const width of [390, 320]) {
      test(`US-003/AK-2: longest content range stays on one line at ${width} px (${lang})`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(detailUrl(withLongestRange));
        await expect(page.getByRole('table')).toBeVisible();
        const cell = page
          .getByRole('table')
          .locator('tbody tr')
          .nth(longestRangeIdx)
          .locator('td:nth-child(3)');
        await expect(cell).toContainText('–');
        const lines = await cell.evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
        });
        expect(lines, `${withLongestRange.id} range cell lines`).toBe(1);
      });
    }

    for (const m of new Set([mostElements, longestNames])) {
      for (const percent of [120, 200]) {
        test(`US-003/AK-10: ${m.id} table and data fit 320 px at ${percent} % text (${lang})`, async ({
          page,
        }) => {
          await page.setViewportSize({ width: 320, height: 800 });
          await page.goto(detailUrl(m));
          await expect(page.getByRole('table')).toBeVisible();
          if (percent === 120) await forceWideFont(page);
          else await setTextSize(page, percent);
          expect(await rightEdge(page, 'main table, main dl')).toBeLessThanOrEqual(320.5);
        });
      }
    }
  });
}

// US-003/AK-2, AK-10: the column headers of the composition table, for every delivered locale (derived from the folders).
for (const lang of readdirSync(resolve(process.cwd(), 'src/i18n/locales'))) {
  test.describe(`table header (${lang})`, () => {
    test.use({ locale: lang });
    const { composition } = readJson<{ composition: Record<string, string> }>(
      `src/i18n/locales/${lang}/detail.json`,
    );

    test(`US-003/AK-2, AK-10: column headers have no word broken inside the word at 320 px (${lang})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(detailUrl(catalog.materials[0]!));
      await expect(page.getByRole('table').locator('thead th')).toHaveText([
        composition.element!,
        composition.name!,
        composition.content!,
      ]);
      expect(await brokenWords(page, 'thead th'), 'column headers').toEqual([]);
    });
  });
}
