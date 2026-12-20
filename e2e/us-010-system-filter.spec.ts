import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations } from './support/a11y';
import { serveCatalog } from './support/catalog';
import { FILTER_UPDATE_BUDGET_MS, FILTER_UPDATE_RUNS, median } from './support/perf';
import { expectTouchTargets } from './support/touch-targets';

// Task US-010/T2: acceptance tests against the delivered catalog; expectations derive from catalog and locale files.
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
type Catalog = { groups: { id: string }[]; materials: Material[] };
const catalog = readJson<Catalog>('public/data/catalog.json');
const all = catalog.materials;

type Lang = 'de' | 'fr';
const texts = (lang: Lang) => ({
  search: readJson<Tree>(`src/i18n/locales/${lang}/search.json`),
  detail: readJson<Tree>(`src/i18n/locales/${lang}/detail.json`),
});
const de = texts('de');

// Independent derivation of the expected data (not taken from app code).
const systemsOf = (m: Material) => (m.designations ?? []).map((d) => d.system);
// One sort rule as in the app (src/domain/filter.ts): code point order, not locale order.
const systems = [...new Set(all.flatMap(systemsOf))].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
const withSystem = (s: string, pool = all) => pool.filter((m) => systemsOf(m).includes(s));
const norm = (s: string) => s.toLowerCase().replace(/[\s.-]/g, '');
// US-002/AK-12: digit-first terms with a dot search only the number prefix.
const isNumberSpelling = (term: string) => /^\d[\d. ]*$/.test(term.trim()) && term.includes('.');
const byTerm = (term: string, pool = all) =>
  pool.filter((m) =>
    isNumberSpelling(term)
      ? norm(m.number).startsWith(norm(term))
      : [m.number, m.name, ...(m.designations ?? []).map((d) => d.value)].some((c) =>
          norm(c).includes(norm(term)),
        ),
  );
const elementsOf = (m: Material) => m.composition.map((c) => c.element);
const hrefOf = (m: Material) => `#/material/${encodeURIComponent(m.id)}`;

// A system that restricts the list (a proper, non-empty subset) is needed for most tests.
const sys = systems.find((s) => withSystem(s).length > 0 && withSystem(s).length < all.length)!;

const links = (page: Page) => page.locator('main a[href^="#/material/"]');
const label = (page: Page, text: string) => page.getByLabel(text, { exact: true });
const systemSelect = (page: Page, lang: Lang = 'de') =>
  label(page, texts(lang).search.system.label);
const groupSelect = (page: Page, lang: Lang = 'de') => label(page, texts(lang).search.group.label);
const elementSelect = (page: Page, lang: Lang = 'de') =>
  label(page, texts(lang).search.element.label);
const searchInput = (page: Page, lang: Lang = 'de') => label(page, texts(lang).search.term.label);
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
const hashParams = (page: Page) =>
  page.evaluate(() => new URLSearchParams(location.hash.split('?')[1] ?? '').toString());

test('US-010/AK-2: precondition, demo catalog offers several systems and a restricting one', () => {
  expect(systems.length).toBeGreaterThan(1);
  expect(sys).toBeDefined();
});

test.describe('system filter (US-010)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expectList(page, all);
  });

  test('US-010/AK-1: selecting a system lists exactly materials with a designation in it, one by one', async ({
    page,
  }) => {
    for (const s of systems) {
      await systemSelect(page).selectOption(s);
      const expected = withSystem(s);
      expect(expected.length).toBeGreaterThan(0);
      await expectList(page, expected);
    }
    await systemSelect(page).selectOption('');
    await expectList(page, all);
  });

  test('US-010/AK-1: materials without a designation in the system are not listed (negative)', async ({
    page,
  }) => {
    await systemSelect(page).selectOption(sys);
    await expectList(page, withSystem(sys));
    const excluded = all.filter((m) => !systemsOf(m).includes(sys));
    expect(excluded.length).toBeGreaterThan(0);
    for (const m of excluded) await expect(page.locator(`a[href="${hrefOf(m)}"]`)).toHaveCount(0);
  });

  test('US-010/AK-2: options are exactly the systems in the catalog, alphabetical, after "Alle"', async ({
    page,
  }) => {
    const options = await systemSelect(page).locator('option').allTextContents();
    expect(options[0]).toBe(de.search.all);
    expect(options.slice(1)).toEqual(systems);
  });

  test('US-010/AK-2: system names stay untranslated in French', async ({ page }) => {
    await page.getByRole('button', { name: 'Français' }).click();
    const fr = texts('fr');
    const options = await systemSelect(page, 'fr').locator('option').allTextContents();
    expect(options[0]).toBe(fr.search.all);
    expect(options.slice(1)).toEqual(systems);
  });

  test('US-010/AK-3: search, group, element and system combine with AND', async ({ page }) => {
    // derive a combination of all four conditions where the system really restricts the result
    let combo: { term: string; group: string; element: string; system: string } | undefined;
    outer: for (const s of systems) {
      for (const m of withSystem(s)) {
        const term = m.number.slice(0, 3);
        for (const element of elementsOf(m)) {
          const rest = byTerm(term).filter(
            (x) => x.group === m.group && elementsOf(x).includes(element),
          );
          const hits = withSystem(s, rest);
          if (hits.length > 0 && hits.length < rest.length) {
            combo = { term, group: m.group, element, system: s };
            break outer;
          }
        }
      }
    }
    expect(combo, 'catalog has a combination where the system restricts').toBeDefined();
    const c = combo!;
    await searchInput(page).fill(c.term);
    await groupSelect(page).selectOption(c.group);
    await elementSelect(page).selectOption(c.element);
    await systemSelect(page).selectOption(c.system);
    const expected = withSystem(c.system, byTerm(c.term)).filter(
      (m) => m.group === c.group && elementsOf(m).includes(c.element),
    );
    expect(expected.length).toBeGreaterThan(0);
    await expectList(page, expected);
  });

  test('US-010/AK-3: system and group combine with AND, for every pair', async ({ page }) => {
    for (const g of catalog.groups) {
      for (const s of systems) {
        await groupSelect(page).selectOption(g.id);
        await systemSelect(page).selectOption(s);
        const expected = withSystem(
          s,
          all.filter((m) => m.group === g.id),
        );
        if (expected.length === 0) {
          await expect(page.getByText(de.search.none.title, { exact: true })).toBeVisible();
          await expect(links(page)).toHaveCount(0);
        } else {
          await expectList(page, expected);
        }
      }
    }
  });

  test('US-010/AK-4: filter is a parameter in the address', async ({ page }) => {
    await systemSelect(page).selectOption(sys);
    await expectList(page, withSystem(sys));
    expect(new URLSearchParams(await hashParams(page)).get('system')).toBe(sys);
    await systemSelect(page).selectOption('');
    expect(new URLSearchParams(await hashParams(page)).has('system')).toBe(false);
  });

  test('US-010/AK-4: filter and search survive detail and back (button, gesture) and reopening the address', async ({
    page,
  }) => {
    const term = '1';
    await systemSelect(page).selectOption(sys);
    await searchInput(page).fill(term);
    const expected = withSystem(sys, byTerm(term));
    expect(expected.length).toBeGreaterThan(0);
    await expectList(page, expected);
    await searchInput(page).blur();
    const hashBefore = await page.evaluate(() => location.hash);

    for (const how of ['button', 'gesture'] as const) {
      await links(page).first().click();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(links(page)).toHaveCount(0);
      if (how === 'button') await page.getByRole('button', { name: de.detail.back }).click();
      else await page.goBack();
      await expectList(page, expected);
      await expect(systemSelect(page)).toHaveValue(sys);
      await expect(searchInput(page)).toHaveValue(term);
      expect(await page.evaluate(() => location.hash)).toBe(hashBefore);
    }

    await page.reload();
    await expect(systemSelect(page)).toHaveValue(sys);
    await expectList(page, expected);
    await page.goto('about:blank');
    await page.goto(`/${hashBefore}`);
    await expect(systemSelect(page)).toHaveValue(sys);
    await expect(searchInput(page)).toHaveValue(term);
    await expectList(page, expected);
  });

  test('US-010/AK-4: scroll position is restored after detail and back', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 500 });
    await systemSelect(page).selectOption(sys);
    await expectList(page, withSystem(sys));
    await searchInput(page).blur();
    const maxScroll = await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    );
    expect(maxScroll, 'filtered list must be scrollable in this viewport').toBeGreaterThan(80);
    const target = Math.min(300, maxScroll - 10);
    await page.evaluate((y) => window.scrollTo(0, y), target);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(target - 3);
    const href = await page.evaluate(() => {
      const a = Array.from(
        document.querySelectorAll<HTMLAnchorElement>('main a[href^="#/material/"]'),
      ).find((el) => {
        const r = el.getBoundingClientRect();
        return r.top > 20 && r.bottom < window.innerHeight - 20;
      });
      return a!.getAttribute('href')!;
    });
    // record the position at the moment of the tap (Playwright may scroll the link into view first)
    await page.evaluate(() => {
      const w = window as unknown as { __yAtTap?: number };
      window.addEventListener('pointerdown', () => (w.__yAtTap = window.scrollY), {
        capture: true,
        once: true,
      });
    });
    await page.locator(`a[href="${href}"]`).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const y = await page.evaluate(() => (window as unknown as { __yAtTap: number }).__yAtTap);
    await page.goBack();
    await expectList(page, withSystem(sys));
    await expect(systemSelect(page)).toHaveValue(sys);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y - 3);
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(y + 3);
  });

  test('US-010/AK-5: unknown system in the address is ignored, no error message', async ({
    page,
  }) => {
    const other = sys.toLowerCase() === sys ? sys.toUpperCase() : sys.toLowerCase();
    for (const value of ['XYZ', other, '']) {
      await page.goto('about:blank');
      await page.goto(`/#/?system=${encodeURIComponent(value)}`);
      await expectList(page, all);
      await expect(systemSelect(page)).toHaveValue('');
      await expect(page.getByRole('alert')).toHaveCount(0);
      await expect(page.getByText(de.search.none.title, { exact: true })).toHaveCount(0);
      await expect(liveRegion(page)).toHaveText(countText(all.length));
    }
  });

  test('US-010/AK-5: unknown system is ignored while other parameters still apply', async ({
    page,
  }) => {
    await page.goto('about:blank');
    const group = catalog.groups[0]!.id;
    await page.goto(`/#/?system=XYZ&group=${encodeURIComponent(group)}`);
    await expectList(
      page,
      all.filter((m) => m.group === group),
    );
    await expect(groupSelect(page)).toHaveValue(group);
  });

  test('US-010/AK-5: a known system in the address is applied (counter-check)', async ({
    page,
  }) => {
    await page.goto('about:blank');
    await page.goto(`/#/?system=${encodeURIComponent(sys)}`);
    await expectList(page, withSystem(sys));
    await expect(systemSelect(page)).toHaveValue(sys);
  });

  test('US-010/AK-6: no hits shows hint; reset also clears the system filter', async ({ page }) => {
    // derive a system/group pair without hits (the test fails if the catalog has none)
    const pair = catalog.groups
      .flatMap((g) => systems.map((s) => [g.id, s] as const))
      .find(
        ([g, s]) =>
          withSystem(
            s,
            all.filter((m) => m.group === g),
          ).length === 0,
      );
    expect(pair, 'catalog has a group/system pair without hits').toBeDefined();
    await groupSelect(page).selectOption(pair![0]);
    await systemSelect(page).selectOption(pair![1]);
    await expect(page.getByText(de.search.none.title, { exact: true })).toBeVisible();
    await expect(links(page)).toHaveCount(0);
    await page.getByRole('button', { name: de.search.none.reset }).click();
    await expectList(page, all);
    await expect(systemSelect(page)).toHaveValue('');
    await expect(groupSelect(page)).toHaveValue('');
    await expect(searchInput(page)).toHaveValue('');
    expect(new URLSearchParams(await hashParams(page)).has('system')).toBe(false);
  });

  test('US-010/AK-6: reset clears the system when search term and system leave no hit', async ({
    page,
  }) => {
    await systemSelect(page).selectOption(sys);
    await searchInput(page).fill('zzzz');
    await expect(page.getByText(de.search.none.title, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: de.search.none.reset }).click();
    await expectList(page, all);
    await expect(systemSelect(page)).toHaveValue('');
  });

  test('US-010/AK-6: withdrawing the system filter widens the list again', async ({ page }) => {
    await systemSelect(page).selectOption(sys);
    await searchInput(page).fill('1');
    const narrow = withSystem(sys, byTerm('1'));
    await expectList(page, narrow);
    await systemSelect(page).selectOption('');
    await expectList(page, byTerm('1'));
    expect(byTerm('1').length).toBeGreaterThan(narrow.length);
  });

  test('US-010/AK-7: live region announces the hit count, also for 0', async ({ page }) => {
    const live = liveRegion(page);
    await expect(live).toHaveAttribute('aria-live', /polite|assertive/);
    await expect(live).toHaveText(countText(all.length));
    for (const s of systems) {
      await systemSelect(page).selectOption(s);
      await expect(live).toHaveText(countText(withSystem(s).length));
    }
    await searchInput(page).fill('zzzz');
    await expect(live).toHaveText(countText(0));
    await page.getByRole('button', { name: de.search.none.reset }).click();
    await expect(live).toHaveText(countText(all.length));
  });

  test('US-010/AK-9: label is visible; update without page change and within 100 ms', async ({
    page,
  }) => {
    await expect(page.locator('label', { hasText: de.search.system.label }).first()).toBeVisible();
    await page.evaluate(() => Object.assign(window, { __marker: 1 }));
    const path = new URL(page.url()).pathname;
    // Measured inside the browser (performance.now) from the change event until a painted frame shows
    // the new list; median over alternating changes. The binding measurement is src/domain/filter.perf.test.ts.
    const expectedCounts = { filtered: withSystem(sys).length, all: all.length };
    const samples = await page.evaluate(
      async ([labelText, value, runs, counts]) => {
        const lab = Array.from(document.querySelectorAll('label')).find(
          (l) => l.textContent?.trim() === labelText,
        )!;
        const select = document.getElementById(lab.htmlFor) as HTMLSelectElement;
        const count = () => document.querySelectorAll('main a[href^="#/material/"]').length;
        const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
        const out: number[] = [];
        for (let i = 0; i < (runs as number); i++) {
          const toFiltered = i % 2 === 0;
          const target = toFiltered
            ? (counts as typeof expectedCounts).filtered
            : (counts as typeof expectedCounts).all;
          const t0 = performance.now();
          select.value = toFiltered ? (value as string) : '';
          select.dispatchEvent(new Event('change', { bubbles: true }));
          await frame();
          while (count() !== target && performance.now() - t0 < 2000) await frame();
          out.push(performance.now() - t0);
          // let the page settle before the next run
          await frame();
        }
        return out;
      },
      [de.search.system.label, sys, FILTER_UPDATE_RUNS, expectedCounts] as const,
    );
    const ms = median(samples.slice(1)); // first run is warm-up
    console.log(
      `US-010/AK-9 median ${ms.toFixed(1)} ms (samples ${samples.map((s) => s.toFixed(0)).join(', ')})`,
    );
    expect(ms).toBeLessThanOrEqual(FILTER_UPDATE_BUDGET_MS);
    // the run count is odd, so the last change left the filter set
    await expectList(page, withSystem(sys));
    expect(await page.evaluate(() => (window as unknown as { __marker: number }).__marker)).toBe(1);
    expect(new URL(page.url()).pathname).toBe(path);
  });
});

test.describe('system filter without designations (US-010)', () => {
  test('US-010/AK-8: filter is not offered when the catalog has no designation', async ({
    page,
  }) => {
    const stripped = structuredClone(catalog) as Catalog;
    for (const m of stripped.materials) delete m.designations;
    await serveCatalog(page, JSON.stringify(stripped));
    await page.goto('/');
    await expect(links(page)).toHaveCount(all.length);
    await expect(page.getByText(de.search.system.label, { exact: true })).toHaveCount(0);
    await expect(groupSelect(page)).toBeVisible();
    // no empty select anywhere
    for (const sel of await page.locator('select').all()) {
      expect(await sel.locator('option').count()).toBeGreaterThan(1);
    }
  });

  test('US-010/AK-8: empty designation lists count as none; a system in the address is ignored', async ({
    page,
  }) => {
    const stripped = structuredClone(catalog) as Catalog;
    for (const m of stripped.materials) m.designations = [];
    await serveCatalog(page, JSON.stringify(stripped));
    await page.goto(`/#/?system=${encodeURIComponent(sys)}`);
    await expect(links(page)).toHaveCount(all.length);
    await expect(page.getByText(de.search.system.label, { exact: true })).toHaveCount(0);
  });

  test('US-010/AK-8: filter appears as soon as one designation exists (counter-check)', async ({
    page,
  }) => {
    const one = structuredClone(catalog) as Catalog;
    for (const m of one.materials) delete m.designations;
    one.materials[0]!.designations = [{ system: 'ZZ', value: '1' }];
    await serveCatalog(page, JSON.stringify(one));
    await page.goto('/');
    await expect(systemSelect(page)).toBeVisible();
    expect(await systemSelect(page).locator('option').allTextContents()).toEqual([
      de.search.all,
      'ZZ',
    ]);
  });
});

for (const lang of ['de', 'fr'] as const) {
  test.describe(`system filter quality (${lang})`, () => {
    test.use({ locale: lang === 'fr' ? 'fr-CH' : 'de-DE' });
    const t = texts(lang);

    test(`US-010/AK-9: label in ${lang} is visible and tied to the select`, async ({ page }) => {
      await page.goto('/');
      await expect(links(page).first()).toBeVisible();
      await expect(page.locator('label', { hasText: t.search.system.label }).first()).toBeVisible();
      await expect(systemSelect(page, lang)).toBeVisible();
      await systemSelect(page, lang).selectOption(sys);
      await expect(liveRegion(page)).toHaveText(countText(withSystem(sys).length, lang));
    });

    for (const colorScheme of ['light', 'dark'] as const) {
      test(`US-010/AK-9: no a11y violations (${lang}, ${colorScheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await page.goto('/');
        await expect(links(page).first()).toBeVisible();
        await expectNoA11yViolations(page);
        await systemSelect(page, lang).selectOption(sys);
        await expectList(page, withSystem(sys));
        await expectNoA11yViolations(page);
        await searchInput(page, lang).fill('zzzz');
        await expect(page.getByRole('button', { name: t.search.none.reset })).toBeVisible();
        await expectNoA11yViolations(page);
      });
    }

    for (const width of [320, 375, 430]) {
      test(`US-010/AK-9: system filter is at least 44 px at ${width} px (${lang})`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/');
        await expect(links(page).first()).toBeVisible();
        const box = (await systemSelect(page, lang).boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(43.5);
        expect(box.width).toBeGreaterThanOrEqual(43.5);
        await expectTouchTargets(page);
        await systemSelect(page, lang).selectOption(sys);
        await expectList(page, withSystem(sys));
        await expectTouchTargets(page);
        await searchInput(page, lang).fill('zzzz');
        await expect(page.getByRole('button', { name: t.search.none.reset })).toBeVisible();
        await expectTouchTargets(page);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }
  });
}
