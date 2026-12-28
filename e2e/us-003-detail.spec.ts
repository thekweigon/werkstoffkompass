import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations } from './support/a11y';
import { failCatalog, serveCatalog } from './support/catalog';
import { expectTouchTargets } from './support/touch-targets';
import { forceWideFont, horizontalOverflow } from './support/wide-font';

// Task US-003/T2: acceptance tests against the delivered catalog; expectations derive from catalog and locale files.
// Locale files are nested string trees; Tree & string lets tests index them like the app does.
interface Tree {
  [key: string]: Tree & string;
}
function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8')) as T;
}
type Entry = { element: string; min?: number; max?: number; value?: number; balance?: true };
type Material = {
  id: string;
  number: string;
  name: string;
  group: string;
  standard: string;
  sourceId: string;
  designations?: { system: string; value: string }[];
  composition: Entry[];
};
type Catalog = {
  sources: { id: string; title: string; publisher: string; url: string; license: string }[];
  materials: Material[];
};
const catalog = readJson<Catalog>('public/data/catalog.json');
const all = catalog.materials;
const withDesig = all.find((m) => m.designations?.length)!;
const withoutDesig = all.find((m) => !m.designations?.length)!;

type Lang = 'de' | 'fr';
const L = (lang: Lang) => ({
  detail: readJson<Tree>(`src/i18n/locales/${lang}/detail.json`),
  search: readJson<Tree>(`src/i18n/locales/${lang}/search.json`),
  status: readJson<Tree>(`src/i18n/locales/${lang}/status.json`),
  names: readJson<{ group: Record<string, string>; element: Record<string, string> }>(
    `src/i18n/locales/${lang}/catalog.json`,
  ),
});
const de = L('de');

function fmtContent(e: Entry, lang: Lang): string {
  const nf = new Intl.NumberFormat(lang, { maximumFractionDigits: 3 });
  if (e.balance) return L(lang).detail.content.balance;
  if (e.value !== undefined) return nf.format(e.value);
  if (e.min !== undefined && e.max !== undefined)
    return `${nf.format(e.min)} – ${nf.format(e.max)}`;
  if (e.max !== undefined) return `≤ ${nf.format(e.max)}`;
  return `≥ ${nf.format(e.min!)}`;
}
const detailUrl = (m: Material) => `/#/material/${encodeURIComponent(m.id)}`;
const spaceNorm = (s: string) => s.replace(/\s+/g, ' ').trim();

async function expectTable(page: Page, m: Material, lang: Lang = 'de') {
  const t = L(lang);
  const rows = page.getByRole('table').locator('tbody tr');
  await expect(rows).toHaveCount(m.composition.length);
  for (let i = 0; i < m.composition.length; i++) {
    const e = m.composition[i]!;
    const cells = await rows.nth(i).locator('th, td').allInnerTexts();
    expect(cells.map(spaceNorm), `${m.id} row ${i}`).toEqual([
      e.element,
      t.names.element[e.element],
      fmtContent(e, lang),
    ]);
  }
}

test.describe('detail (US-003)', () => {
  test('US-003/AK-1: metadata number, short name, group, standard, designations', async ({
    page,
  }) => {
    for (const m of [withDesig, all[0]!, all[all.length - 1]!]) {
      await page.goto(detailUrl(m));
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(m.name);
      const main = page.locator('main');
      const pairs: [string, string][] = [
        [de.detail.meta.number, m.number],
        [de.detail.meta.name, m.name],
        [de.detail.meta.group, de.names.group[m.group]!],
        [de.detail.meta.standard, m.standard],
      ];
      for (const [label, value] of pairs) {
        await expect(main.locator('dt', { hasText: label }).first()).toBeVisible();
        await expect(main.locator('dd', { hasText: value }).first()).toBeVisible();
      }
      // designations are shown in the section "equivalents" (US-009/AK-1) as dt (system) / dd (value) pairs
      const region = page.getByRole('region', { name: de_equivalents.heading, exact: true });
      const rows = await region
        .locator('dl > div')
        .evaluateAll((els) =>
          els.map((el) => [
            el.querySelector('dt')?.textContent?.trim() ?? '',
            el.querySelector('dd')?.textContent?.trim() ?? '',
          ]),
        );
      for (const d of m.designations ?? [])
        expect(
          rows.some(([sys, val]) => sys === d.system && val!.split(', ').includes(d.value)),
          `${m.id}: ${d.system} ${d.value}`,
        ).toBe(true);
    }
  });

  test('US-003/AK-2, AK-3: one row per element in catalog order, all content forms (all materials)', async ({
    page,
  }) => {
    await page.goto(detailUrl(all[0]!));
    for (const m of all) {
      await page.goto(detailUrl(m));
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(m.name);
      await expectTable(page, m);
    }
  });

  test('US-003/AK-2: catalog covers range, max, min and balance; base element ("Rest") is first', async ({
    page,
  }) => {
    const kinds = new Set(
      all.flatMap((m) =>
        m.composition.map((e) =>
          e.balance
            ? 'balance'
            : e.value !== undefined
              ? 'value'
              : `${e.min !== undefined ? 'min' : ''}${e.max !== undefined ? 'max' : ''}`,
        ),
      ),
    );
    expect([...kinds]).toEqual(expect.arrayContaining(['balance', 'max', 'minmax']));
    for (const m of all.filter((x) => x.composition.some((e) => e.balance))) {
      expect(m.composition[0]!.balance, `${m.id} data: balance first`).toBe(true);
    }
    const m = all.find((x) => x.composition.some((e) => e.balance))!;
    await page.goto(detailUrl(m));
    await expect(page.getByRole('table').locator('tbody tr').first()).toContainText(
      de.detail.content.balance,
    );
  });

  test('US-003/AK-2: fixed value is shown without sign (fixture)', async ({ page }) => {
    const m = all.find((x) => x.id === '1.4301') ?? all[0]!;
    const modified = structuredClone(catalog) as Catalog;
    const target = modified.materials.find((x) => x.id === m.id)!;
    const idx = target.composition.findIndex((e) => !e.balance);
    const el = target.composition[idx]!.element;
    target.composition[idx] = { element: el, value: 0.07 };
    await serveCatalog(page, JSON.stringify(modified));
    await page.goto(detailUrl(m));
    const cell = page.getByRole('table').locator('tbody tr').nth(idx).locator('td').last();
    await expect(cell).toHaveText('0,07');
  });

  for (const how of ['button', 'gesture'] as const) {
    test(`US-003/AK-4: back via ${how} returns with unchanged search, filter and scroll position`, async ({
      page,
    }) => {
      await page.goto('/');
      await expect(page.locator('main a[href^="#/material/"]').first()).toBeVisible();
      // pick a term that leaves a scrollable list, derived from the data
      const candidates = ['1', 'a', 'e', 's', 'n', 'c'];
      const norm = (s: string) => s.toLowerCase().replace(/[\s.-]/g, '');
      const term = candidates.find(
        (c) =>
          all.filter(
            (m) =>
              m.composition.some((e) => e.element === 'Mn') &&
              [m.number, m.name].some((x) => norm(x).includes(c)),
          ).length >= 15,
      )!;
      expect(term).toBeDefined();
      await page.getByLabel(de.search.term.label, { exact: true }).fill(term);
      await page.getByLabel(de.search.element.label, { exact: true }).selectOption('Mn');
      const expectedCount = all.filter(
        (m) =>
          m.composition.some((e) => e.element === 'Mn') &&
          [m.number, m.name].some((x) => norm(x).includes(term)),
      ).length;
      await expect(page.locator('main a[href^="#/material/"]')).toHaveCount(expectedCount);
      // WebKit reveals the focused search field with a delay after typing and under load does so after our own
      // scroll (observed: 450 -> 167 with the input still active). Leave the field before scrolling.
      await page.getByLabel(de.search.term.label, { exact: true }).blur();
      const hashBefore = await page.evaluate(() => location.hash);

      // three rounds: a native-click heuristic failed from round two on (history no longer grows)
      for (let round = 1; round <= 3; round++) {
        await page.evaluate(() => window.scrollTo(0, 450));
        // wait for the target itself, not just "somewhere below the top": while the scroll settles, the link moves
        // and Playwright would scroll it into view again before the tap
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(447);
        const href = await page.evaluate(() => {
          const a = Array.from(
            document.querySelectorAll<HTMLAnchorElement>('main a[href^="#/material/"]'),
          ).find((el) => {
            const r = el.getBoundingClientRect();
            return r.top > 160 && r.bottom < window.innerHeight - 20;
          });
          return a!.getAttribute('href')!;
        });
        // Playwright may scroll the link into view before it clicks. The position that must come back is the one
        // at the moment of the tap, so it is recorded by the page itself on pointerdown.
        await page.evaluate(() => {
          const w = window as unknown as { __yAtTap?: number };
          delete w.__yAtTap;
          window.addEventListener('pointerdown', () => (w.__yAtTap = window.scrollY), {
            capture: true,
            once: true,
          });
        });
        await page.locator(`a[href="${href}"]`).click();
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        // overview is gone: its search field no longer exists (the detail view itself may contain links to other
        // materials since US-009, so the overview list cannot be recognised by the link selector alone)
        await expect(page.getByLabel(de.search.term.label, { exact: true })).toHaveCount(0);
        const y = (await page.evaluate(
          () => (window as unknown as { __yAtTap?: number }).__yAtTap,
        ))!;
        // a Playwright scroll before the tap would show up here instead of being swallowed
        expect(Math.abs(y - 450)).toBeLessThanOrEqual(3);
        if (how === 'button') await page.getByRole('button', { name: de.detail.back }).click();
        else await page.goBack();
        await expect(page.locator('main a[href^="#/material/"]')).toHaveCount(expectedCount);
        expect(await page.evaluate(() => location.hash)).toBe(hashBefore);
        await expect(page.getByLabel(de.search.term.label, { exact: true })).toHaveValue(term);
        await expect(page.getByLabel(de.search.element.label, { exact: true })).toHaveValue('Mn');
        await expect
          .poll(() => page.evaluate(() => window.scrollY), {
            message: `scroll via ${how}, round ${round}`,
          })
          .toBeGreaterThan(y - 3);
        expect(await page.evaluate(() => window.scrollY)).toBeLessThan(y + 3);
      }
    });
  }

  // Complements the coverage in the browser; the reliable regression check for this race is the unit test
  // 'saves the position on unmount even if its scroll event was not dispatched yet' (scrollRestoration.test.tsx).
  test('US-003/AK-4: back restores the position when navigating before the scroll event was dispatched', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('main a[href^="#/material/"]').first()).toBeVisible();
    // scroll and open a material in the same task: WebKit dispatches the scroll event only with the next frame
    const y = await page.evaluate(() => {
      window.scrollTo(0, 450);
      const y = window.scrollY;
      const a = Array.from(
        document.querySelectorAll<HTMLAnchorElement>('main a[href^="#/material/"]'),
      ).find((el) => el.getBoundingClientRect().top > 160)!;
      a.click();
      return y;
    });
    expect(y).toBeGreaterThan(300);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('button', { name: de.detail.back }).click();
    await expect(page.locator('main a[href^="#/material/"]').first()).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y - 3);
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(y + 3);
  });

  test('US-003/AK-4: overview at top, detail scrolled down, back shows the top again', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('main a[href^="#/material/"]').first()).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    // Tap an entry at a point that is visible right now. locator.click() would first scroll a partly hidden entry
    // into view, and the test would then depend on the height of the header bar and of the content above the list.
    const target = await page.evaluate(() => {
      for (const a of document.querySelectorAll<HTMLAnchorElement>('main a[href^="#/material/"]')) {
        const r = a.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = (Math.max(r.top, 0) + Math.min(r.bottom, window.innerHeight)) / 2;
        if (a.contains(document.elementFromPoint(x, y))) return { x, y };
      }
      return null;
    });
    expect(target, 'precondition: a list entry is visible without scrolling').not.toBeNull();
    await page.evaluate(() => {
      window.addEventListener(
        'pointerdown',
        () => ((window as unknown as { __yAtTap?: number }).__yAtTap = window.scrollY),
        { capture: true, once: true },
      );
    });
    await page.mouse.click(target!.x, target!.y);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: de.detail.back })).toBeVisible();
    expect(
      await page.evaluate(() => (window as unknown as { __yAtTap?: number }).__yAtTap),
      'precondition: the overview was at the top when tapped',
    ).toBe(0);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await page.getByRole('button', { name: de.detail.back }).click();
    await expect(page.locator('main a[href^="#/material/"]').first()).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('US-003/AK-5: direct address in a new tab and a fresh context shows the material', async ({
    page,
    browser,
  }, testInfo) => {
    const m = withDesig;
    const tab = await page.context().newPage();
    await tab.goto(detailUrl(m));
    await expect(tab.getByRole('heading', { level: 1 })).toHaveText(m.name);
    await tab.close();
    const ctx = await browser.newContext({
      baseURL: testInfo.project.use.baseURL,
      locale: 'de-DE',
    });
    const fresh = await ctx.newPage();
    await fresh.goto(detailUrl(m));
    await expect(fresh.getByRole('heading', { level: 1 })).toHaveText(m.name);
    await expectTable(fresh, m);
    await ctx.close();
  });

  test('US-003/AK-5: ids with special characters (space, plus) resolve through the address', async ({
    page,
  }) => {
    const odd = all.find((m) => /[^A-Za-z0-9.-]/.test(m.id));
    test.skip(!odd, 'no id with special characters in catalog');
    await page.goto(detailUrl(odd!));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(odd!.name);
  });

  test('US-003/AK-6: element table has column headers with scope', async ({ page }) => {
    await page.goto(detailUrl(withDesig));
    const table = page.getByRole('table');
    await expect(table.getByRole('columnheader')).toHaveCount(3);
    const scopes = await table
      .locator('thead th')
      .evaluateAll((els) => els.map((e) => e.getAttribute('scope')));
    expect(scopes).toEqual(['col', 'col', 'col']);
    await expect(table.getByRole('columnheader').nth(0)).toHaveText(de.detail.composition.element);
    await expect(table.getByRole('columnheader').nth(2)).toHaveText(de.detail.composition.content);
    expect(await table.locator('thead').count()).toBe(1);
  });

  test('US-003/AK-7: source as text (title, publisher, license), no link, demo-data notice', async ({
    page,
  }) => {
    const m = withDesig;
    const src = catalog.sources.find((s) => s.id === m.sourceId)!;
    await page.goto(detailUrl(m));
    const section = page.getByRole('region', { name: de.detail.source.heading });
    await expect(section).toContainText(src.title);
    await expect(section).toContainText(src.publisher);
    await expect(section).toContainText(src.license);
    await expect(section).toContainText(de.detail.source.disclaimer);
    await expect(section.locator('a')).toHaveCount(0);
    await expect(page.locator('main a[href^="http"]')).toHaveCount(0);
    expect(await page.locator('main').innerText()).not.toContain(src.url);
  });

  test('US-003/AK-8: unknown id shows hint and a button back to the overview', async ({ page }) => {
    await page.goto('/#/material/does-not-exist-123');
    await expect(page.getByText(de.detail.notFound.title, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: de.detail.notFound.toOverview }).click();
    await expect(page.locator('main a[href^="#/material/"]')).toHaveCount(all.length);
    await expect(page.getByText(de.detail.notFound.title)).toHaveCount(0);
  });

  // Without a stored catalog state (US-006): once a catalog is stored locally, the same address opens offline instead.
  test('US-003/AK-9: direct address with failing catalog shows the error with retry', async ({
    page,
  }) => {
    await failCatalog(page, 'http');
    await page.goto(detailUrl(withDesig));
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('alert')).toContainText(de.status.error.title);
    await page.unroute('**/data/catalog.json*');
    await page.getByRole('button', { name: de.status.error.retry }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(withDesig.name);
  });

  test('US-003/AK-10: back button is visible, >= 44 px, and works without app history', async ({
    page,
  }) => {
    await page.goto(detailUrl(withDesig)); // like a freshly started home-screen app: no in-app history
    const back = page.getByRole('button', { name: de.detail.back });
    await expect(back).toBeVisible();
    const box = (await back.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(43.5);
    expect(box.height).toBeGreaterThanOrEqual(43.5);
    await back.click();
    await expect(page.locator('main a[href^="#/material/"]')).toHaveCount(all.length);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(de_overviewTitle());
  });

  test('US-003/AK-11: no designations means no field, label, section or "undefined"', async ({
    page,
  }) => {
    await page.goto(detailUrl(withoutDesig));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(withoutDesig.name);
    await expect(page.getByRole('heading', { name: de_equivalents.heading })).toHaveCount(0);
    const text = await page.locator('main').innerText();
    expect(text).not.toContain(de_equivalents.heading);
    expect(text).not.toMatch(/undefined|null|NaN/);
    await page.goto(detailUrl(withDesig));
    await expect(page.getByRole('heading', { name: de_equivalents.heading })).toHaveCount(1);
  });
});

const de_equivalents = readJson<{ heading: string }>('src/i18n/locales/de/equivalents.json');

function de_overviewTitle(): string {
  return readJson<{ title: string }>('src/i18n/locales/de/overview.json').title;
}

for (const lang of ['de', 'fr'] as const) {
  test.describe(`detail quality (${lang})`, () => {
    test.use({ locale: lang === 'fr' ? 'fr-CH' : 'de-DE' });

    test(`US-003/AK-2: table content formatted in ${lang}`, async ({ page }) => {
      await page.goto(detailUrl(withDesig));
      await expectTable(page, withDesig, lang);
    });

    for (const colorScheme of ['light', 'dark'] as const) {
      test(`US-003/AK-6: no a11y violations (${lang}, ${colorScheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await page.goto(detailUrl(withDesig));
        await expect(page.getByRole('table')).toBeVisible();
        await expectNoA11yViolations(page);
        await page.goto('/#/material/unknown-xyz');
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expectNoA11yViolations(page);
      });
    }

    for (const width of [320, 375, 430]) {
      test(`US-003/AK-10: touch targets and no horizontal scroll at ${width} px (${lang})`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(detailUrl(withDesig));
        await expect(page.getByRole('table')).toBeVisible();
        await expectTouchTargets(page);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }
  });
}

// Wide fallback fonts and larger text (CI runners, iPhone SE with larger type) must not cause horizontal scroll.
test.describe('US-003/AK-10: no horizontal overflow with wide font at 320 px', () => {
  for (const m of all) {
    test(`US-003/AK-10: ${m.id} fits 320 px with wide font and 120 % text`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(detailUrl(m));
      await expect(page.getByRole('table')).toBeVisible();
      await forceWideFont(page);
      const offenders = await page.evaluate(() =>
        [...document.querySelectorAll('body *')]
          .filter((el) => el.getBoundingClientRect().right > 320.5)
          .map((el) => `${el.tagName}.${el.className} ${el.textContent?.slice(0, 40)}`),
      );
      expect(offenders).toEqual([]);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }
});
