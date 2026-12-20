import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { expectNoA11yViolations } from './support/a11y';
import { serveCatalog } from './support/catalog';
import { expectTouchTargets } from './support/touch-targets';
import { forceWideFont, horizontalOverflow } from './support/wide-font';

// Task US-009/T3: acceptance tests for "equivalents in other norms".
// Two data sets: the fixture designations.catalog.json (served through serveCatalog; covers every case) and the delivered
// demo catalog (public/data/catalog.json). Expectations are derived independently from the data and from the locale
// files, never hard-coded (CLAUDE.md test rules). AK-11 (offline) lives in e2e/offline-us-009.spec.ts.
interface Tree {
  [key: string]: Tree & string;
}
function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8')) as T;
}
type Designation = { system: string; value: string };
type Material = {
  id: string;
  number: string;
  name: string;
  group: string;
  designations?: Designation[];
};
type Catalog = { groups: { id: string; order: number }[]; materials: Material[] };

const FIXTURE_FILE = 'src/test/fixtures/designations.catalog.json';
const fixtureText = readFileSync(resolve(process.cwd(), FIXTURE_FILE), 'utf8');
const fixture = JSON.parse(fixtureText) as Catalog;
const demo = readJson<Catalog>('public/data/catalog.json');

type Lang = 'de' | 'fr';
const texts = (lang: Lang) => ({
  eq: readJson<Tree>(`src/i18n/locales/${lang}/equivalents.json`),
  detail: readJson<Tree>(`src/i18n/locales/${lang}/detail.json`),
  language: readJson<Tree>(`src/i18n/locales/${lang}/language.json`),
  meta: readJson<{ nativeName: string }>(`src/i18n/locales/${lang}/meta.json`),
});
const de = texts('de');
const fr = texts('fr');
const interp = (tpl: string, vars: Record<string, string>) =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`);

// --- independent derivation of the expectations (not taken from app code) ---
const norm = (s: string) => s.toLowerCase().replace(/[\s.-]+/g, '');
/** Natural order of material numbers (digit runs numerically), code unit order otherwise. */
function naturalCompare(a: string, b: string): number {
  const ca = a.match(/(\d+)|(\D+)/g) ?? [];
  const cb = b.match(/(\d+)|(\D+)/g) ?? [];
  for (let i = 0; i < Math.min(ca.length, cb.length); i++) {
    const x = ca[i]!;
    const y = cb[i]!;
    if (/^\d/.test(x) && /^\d/.test(y)) {
      if (Number(x) !== Number(y)) return Number(x) - Number(y);
    } else if (x !== y) return x < y ? -1 : 1;
  }
  return ca.length - cb.length;
}
const overviewOrder = (c: Catalog) => {
  const rank = new Map(c.groups.map((g) => [g.id, g.order]));
  return [...c.materials].sort(
    (a, b) =>
      (rank.get(a.group) ?? 99) - (rank.get(b.group) ?? 99) || naturalCompare(a.number, b.number),
  );
};
const systemsOf = (m: Material): string[] => [
  ...new Set((m.designations ?? []).map((d) => d.system)),
];
const valuesIn = (m: Material, system: string): string[] =>
  (m.designations ?? []).filter((d) => d.system === system).map((d) => d.value);
/** Other materials sharing system and normalized value with `d`, in overview order. */
const sharing = (c: Catalog, m: Material, d: Designation): Material[] =>
  overviewOrder(c).filter(
    (o) =>
      o.id !== m.id &&
      (o.designations ?? []).some((x) => x.system === d.system && norm(x.value) === norm(d.value)),
  );
/** Distinct (system, normalized value) pairs of m that have at least one other material. */
const sameGroups = (c: Catalog, m: Material) => {
  const seen = new Set<string>();
  const out: { d: Designation; others: Material[] }[] = [];
  for (const d of m.designations ?? []) {
    const key = `${d.system}\u0000${norm(d.value)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const others = sharing(c, m, d);
    if (others.length > 0) out.push({ d, others });
  }
  return out;
};
const byId = (c: Catalog, id: string) => c.materials.find((m) => m.id === id)!;

// Fixture cases, found by data properties (ids only as anchors of the fixture, documented in its README).
const fxMulti = fixture.materials.find(
  (m) => systemsOf(m).length >= 2 && sameGroups(fixture, m).length >= 2,
)!; // 1.4301
const fxNone = fixture.materials.find((m) => !m.designations?.length)!;
const fxUnique = fixture.materials.find(
  (m) => m.designations?.length && sameGroups(fixture, m).length === 0,
)!;
const fx304l = byId(fixture, 'test-304l');
const demoShared = demo.materials.find((m) => sameGroups(demo, m).length > 0)!; // AISI 1045
const demoNone = demo.materials.find((m) => !m.designations?.length)!;
const demoWith = demo.materials.find((m) => m.designations?.length)!;

const detailUrl = (m: Material) => `/#/material/${encodeURIComponent(m.id)}`;
const switcher = (page: Page) => page.getByRole('group', { name: de.language.label });

async function openFixture(page: Page, m: Material, lang: Lang = 'de') {
  await serveCatalog(page, fixtureText);
  await page.goto(detailUrl(m));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(m.name);
  if (lang === 'fr') await frenchOn(page);
}
async function openDemo(page: Page, m: Material, lang: Lang = 'de') {
  await page.goto(detailUrl(m));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(m.name);
  if (lang === 'fr') await frenchOn(page);
}
async function frenchOn(page: Page) {
  await switcher(page).getByRole('button', { name: fr.meta.nativeName }).click();
  await expect(page.getByRole('button', { name: fr.detail.back })).toBeVisible();
}
/** The labelled section (region named by its h2); the outer detail wrapper is a section as well. */
const section = (page: Page, lang: Lang = 'de') =>
  page.getByRole('region', { name: texts(lang).eq.heading, exact: true });
const sameHeading = (lang: Lang, d: Designation) =>
  interp(texts(lang).eq.sameDesignation.heading, d);
/** Fixed text before the placeholders of the list heading ("Weitere Werkstoffe mit der Bezeichnung"). */
const sameHeadingPrefix = (lang: Lang) =>
  texts(lang).eq.sameDesignation.heading.split('{')[0]!.trim();
const linkLabel = (lang: Lang, m: Material) =>
  interp(texts(lang).eq.link.label, { number: m.number, name: m.name });

/** Text of the dt/dd pairs of the section as [system, values] in DOM order. */
async function pairs(sec: Locator): Promise<[string, string][]> {
  const rows = sec.locator('dl > div');
  const n = await rows.count();
  const out: [string, string][] = [];
  for (let i = 0; i < n; i++) {
    out.push([
      (await rows.nth(i).locator('dt').innerText()).trim(),
      (await rows.nth(i).locator('dd').innerText()).trim(),
    ]);
  }
  return out;
}

test.describe('equivalents (US-009)', () => {
  test('US-009/AK-1: section with one entry per norm system (fixture)', async ({ page }) => {
    const m = fxMulti;
    await openFixture(page, m);
    const sec = section(page);
    await expect(sec).toHaveCount(1);
    await expect(sec.getByRole('heading', { level: 2 })).toHaveText(de.eq.heading);
    expect(await pairs(sec)).toEqual(systemsOf(m).map((s) => [s, valuesIn(m, s).join(', ')]));
  });

  test('US-009/AK-1: several values of one system stay in one entry in catalog order (fixture)', async ({
    page,
  }) => {
    const m = fixture.materials.find((x) => systemsOf(x).some((s) => valuesIn(x, s).length > 1))!; // 1.4404: AISI 316L, 316
    expect(m).toBeDefined();
    await openFixture(page, m);
    const rows = await pairs(section(page));
    for (const s of systemsOf(m)) expect(rows).toContainEqual([s, valuesIn(m, s).join(', ')]);
  });

  test('US-009/AK-1: demo catalog: system and designation as dt/dd, not as comma list in the metadata', async ({
    page,
  }) => {
    await openDemo(page, demoWith);
    const sec = section(page);
    for (const s of systemsOf(demoWith)) {
      await expect(sec.locator('dt', { hasText: s })).toHaveCount(1);
      await expect(sec.locator('dd', { hasText: valuesIn(demoWith, s).join(', ') })).toHaveCount(1);
    }
    // the metadata block outside the section no longer carries designations
    await expect(page.locator('main dl').first()).not.toContainText(
      `${demoWith.designations![0]!.system} ${demoWith.designations![0]!.value}`,
    );
  });

  test('US-009/AK-2: note "approximation, no equivalence statement" inside the section (fixture)', async ({
    page,
  }) => {
    await openFixture(page, fxMulti);
    await expect(section(page).getByText(de.eq.note, { exact: true })).toBeVisible();
  });

  test('US-009/AK-2: note inside the section (demo catalog)', async ({ page }) => {
    await openDemo(page, demoWith);
    await expect(section(page).getByText(de.eq.note, { exact: true })).toBeVisible();
  });

  test('US-009/AK-3: no designations means no section, no heading, no note (fixture)', async ({
    page,
  }) => {
    await openFixture(page, fxNone);
    await expect(page.getByRole('heading', { name: de.eq.heading })).toHaveCount(0);
    await expect(page.getByRole('region', { name: de.eq.heading })).toHaveCount(0);
    const text = await page.locator('main').innerText();
    expect(text).not.toContain(de.eq.heading);
    expect(text).not.toContain(de.eq.note);
    expect(text).not.toMatch(/undefined|null|NaN/);
  });

  test('US-009/AK-3: no designations means no section (demo catalog)', async ({ page }) => {
    await openDemo(page, demoNone);
    await expect(page.getByRole('heading', { name: de.eq.heading })).toHaveCount(0);
    expect(await page.locator('main').innerText()).not.toContain(de.eq.note);
  });

  test('US-009/AK-4: links to other materials with the same designation, self excluded (fixture)', async ({
    page,
  }) => {
    const m = fxMulti;
    await openFixture(page, m);
    const sec = section(page);
    const groups = sameGroups(fixture, m);
    expect(groups.length).toBeGreaterThan(0);
    for (const { d, others } of groups) {
      const list = sec.getByRole('list', { name: sameHeading('de', d), exact: true });
      await expect(list.getByRole('link')).toHaveText(others.map((o) => linkLabel('de', o)));
    }
    await expect(sec.getByRole('link', { name: linkLabel('de', m) })).toHaveCount(0);
  });

  test('US-009/AK-4: a link opens the detail view of the other material (fixture)', async ({
    page,
  }) => {
    const m = fxMulti;
    await openFixture(page, m);
    const { others } = sameGroups(fixture, m)[0]!;
    const target = others[0]!;
    await section(page)
      .getByRole('link', { name: linkLabel('de', target), exact: true })
      .first()
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(target.name);
    expect(await page.evaluate(() => location.hash)).toBe(
      `#/material/${encodeURIComponent(target.id)}`,
    );
    // the other material carries the designation as well, and now lists the first one as a link
    await expect(
      section(page)
        .getByRole('link', { name: linkLabel('de', m), exact: true })
        .first(),
    ).toBeVisible();
  });

  test('US-009/AK-4: demo catalog: shared designation links the other material and opens it', async ({
    page,
  }) => {
    const groups = sameGroups(demo, demoShared);
    await openDemo(page, demoShared);
    const sec = section(page);
    for (const { d, others } of groups) {
      await expect(
        sec.getByRole('list', { name: sameHeading('de', d), exact: true }).getByRole('link'),
      ).toHaveText(others.map((o) => linkLabel('de', o)));
    }
    await expect(sec.getByRole('link', { name: linkLabel('de', demoShared) })).toHaveCount(0);
    const target = groups[0]!.others[0]!;
    await sec.getByRole('link', { name: linkLabel('de', target), exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(target.name);
  });

  test('US-009/AK-5: unique designations: no "other materials" heading and no empty list (fixture)', async ({
    page,
  }) => {
    await openFixture(page, fxUnique);
    const sec = section(page);
    await expect(sec).toHaveCount(1);
    await expect(sec.getByRole('heading', { level: 3 })).toHaveCount(0);
    await expect(sec.getByRole('list')).toHaveCount(0);
    await expect(sec.getByRole('link')).toHaveCount(0);
    expect(await sec.innerText()).not.toContain(sameHeadingPrefix('de'));
  });

  test('US-009/AK-5: only designations with other materials get a list (fixture)', async ({
    page,
  }) => {
    // 1.4404 carries AISI 316L, AISI 316 and UNS S31603; none is shared, so no list at all
    const m = fixture.materials.find((x) => systemsOf(x).some((s) => valuesIn(x, s).length > 1))!;
    expect(sameGroups(fixture, m)).toHaveLength(0);
    await openFixture(page, m);
    await expect(section(page).getByRole('list')).toHaveCount(0);
    // 1.4301 shares AISI 304 and UNS S30400 -> exactly one list per shared designation
    await openFixture(page, fxMulti);
    await expect(section(page).getByRole('list')).toHaveCount(sameGroups(fixture, fxMulti).length);
  });

  test('US-009/AK-5: demo catalog: material with unique designation has no list', async ({
    page,
  }) => {
    const m = demo.materials.find(
      (x) => x.designations?.length && sameGroups(demo, x).length === 0,
    )!;
    await openDemo(page, m);
    await expect(section(page).getByRole('heading', { level: 3 })).toHaveCount(0);
    await expect(section(page).getByRole('list')).toHaveCount(0);
  });

  test('US-009/AK-6: spelling variants count as equal, 304 differs from 304L (fixture)', async ({
    page,
  }) => {
    // AISI " 304 " (variant) equals AISI 304; UNS S30400 = "S 30400" = "s30400"
    const m = byId(fixture, '1.4301');
    const variant = byId(fixture, 'test-304-variant');
    const lower = byId(fixture, 'test-304-lower');
    const expectedAisi = sharing(fixture, m, { system: 'AISI', value: '304' });
    expect(expectedAisi.map((o) => o.id)).toContain(variant.id);
    expect(expectedAisi.map((o) => o.id)).not.toContain(fx304l.id);
    await openFixture(page, m);
    const sec = section(page);
    await expect(
      sec
        .getByRole('list', { name: sameHeading('de', { system: 'AISI', value: '304' }) })
        .getByRole('link'),
    ).toHaveText(expectedAisi.map((o) => linkLabel('de', o)));
    const uns = sharing(fixture, m, { system: 'UNS', value: 'S30400' });
    expect(uns.map((o) => o.id)).toEqual(expect.arrayContaining([variant.id, lower.id]));
    await expect(
      sec
        .getByRole('list', { name: sameHeading('de', { system: 'UNS', value: 'S30400' }) })
        .getByRole('link'),
    ).toHaveText(uns.map((o) => linkLabel('de', o)));
    // 304L is not linked from 304 and vice versa
    await expect(sec.getByRole('link', { name: linkLabel('de', fx304l) })).toHaveCount(0);
    await openFixture(page, fx304l);
    await expect(section(page).getByRole('link', { name: linkLabel('de', m) })).toHaveCount(0);
  });

  test('US-009/AK-6: same value in a different system is no match (fixture)', async ({ page }) => {
    // modified in-memory copy: AA gets the value 304; AISI 304 must not link to it
    const copy = JSON.parse(fixtureText) as Catalog;
    const target = byId(copy, 'en-aw-2024');
    target.designations = [{ system: 'AA', value: '304' }];
    await serveCatalog(page, JSON.stringify(copy));
    await page.goto(detailUrl(fxMulti));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(fxMulti.name);
    await expect(section(page).getByRole('link', { name: linkLabel('de', target) })).toHaveCount(0);
  });

  test('US-009/AK-7: links follow the overview sort order, systems the order of the catalog entry (fixture)', async ({
    page,
  }) => {
    // 1.4301: UNS links in overview order differ from file order (test-304-variant comes before test-304-lower in the file)
    const m = fxMulti;
    const uns = sharing(fixture, m, { system: 'UNS', value: 'S30400' });
    const fileOrder = fixture.materials.filter((x) => uns.some((u) => u.id === x.id));
    expect(uns.map((x) => x.id)).not.toEqual(fileOrder.map((x) => x.id));
    await openFixture(page, m);
    await expect(
      section(page)
        .getByRole('list', { name: sameHeading('de', { system: 'UNS', value: 'S30400' }) })
        .getByRole('link'),
    ).toHaveText(uns.map((o) => linkLabel('de', o)));
    // lists appear in the order of the systems in the entry
    const headings = await section(page).getByRole('heading', { level: 3 }).allInnerTexts();
    expect(headings).toEqual(sameGroups(fixture, m).map(({ d }) => sameHeading('de', d)));
  });

  test('US-009/AK-7: systems appear in the catalog order of the entry, also if reversed (fixture copy)', async ({
    page,
  }) => {
    const copy = JSON.parse(fixtureText) as Catalog;
    const m = byId(copy, '1.4301');
    m.designations = [...m.designations!].reverse(); // UNS before AISI
    expect(systemsOf(m)[0]).not.toBe(systemsOf(fxMulti)[0]);
    await serveCatalog(page, JSON.stringify(copy));
    await page.goto(detailUrl(m));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(m.name);
    expect((await pairs(section(page))).map(([s]) => s)).toEqual(systemsOf(m));
    const headings = await section(page).getByRole('heading', { level: 3 }).allInnerTexts();
    expect(headings).toEqual(sameGroups(copy, m).map(({ d }) => sameHeading('de', d)));
  });

  for (const lang of ['de', 'fr'] as const) {
    for (const colorScheme of ['light', 'dark'] as const) {
      test(`US-009/AK-8: heading, term/definition and named links; no a11y violations (${lang}, ${colorScheme}, fixture)`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme });
        await openFixture(page, fxMulti, lang);
        const t = texts(lang);
        const sec = section(page, lang);
        // reachable through a level-2 heading, system and designation read together as term/definition
        await expect(page.getByRole('heading', { level: 2, name: t.eq.heading })).toBeVisible();
        const first = systemsOf(fxMulti)[0]!;
        await expect(sec.getByRole('term').first()).toHaveText(first);
        await expect(sec.getByRole('definition').first()).toHaveText(
          valuesIn(fxMulti, first).join(', '),
        );
        // links are named "number short name"
        const { others } = sameGroups(fixture, fxMulti)[0]!;
        for (const o of others)
          await expect(
            sec.getByRole('link', { name: linkLabel(lang, o), exact: true }).first(),
          ).toBeVisible();
        await expectNoA11yViolations(page);
      });
    }
  }

  test('US-009/AK-8: a11y of the demo catalog detail with links (light, dark)', async ({
    page,
  }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await openDemo(page, demoShared);
      await expect(section(page).getByRole('link').first()).toBeVisible();
      await expectNoA11yViolations(page);
    }
  });

  test('US-009/AK-9: French: heading, note, list heading and aria names translated; data not (fixture)', async ({
    page,
  }) => {
    const m = fxMulti;
    await openFixture(page, m, 'fr');
    const sec = section(page, 'fr');
    await expect(sec).toHaveCount(1);
    await expect(sec.getByText(fr.eq.note, { exact: true })).toBeVisible();
    for (const { d, others } of sameGroups(fixture, m)) {
      const list = sec.getByRole('list', { name: sameHeading('fr', d), exact: true });
      // heading translated, but system, value, numbers and short names stay as in the catalog
      await expect(list.getByRole('link')).toHaveText(others.map((o) => linkLabel('fr', o)));
      expect(sameHeading('fr', d)).toContain(`${d.system} ${d.value}`);
    }
    expect((await pairs(sec)).map(([s]) => s)).toEqual(systemsOf(m));
    const text = await sec.innerText();
    expect(text).not.toContain(de.eq.heading);
    expect(text).not.toContain(de.eq.note);
    expect(text).not.toContain(sameHeadingPrefix('de'));
  });

  test('US-009/AK-9: switching the language on the detail view translates the section without reload', async ({
    page,
  }) => {
    await openFixture(page, fxMulti);
    await expect(section(page).getByText(de.eq.note, { exact: true })).toBeVisible();
    await page.evaluate(() => Object.assign(window, { __marker: 1 }));
    await frenchOn(page);
    await expect(section(page, 'fr').getByText(fr.eq.note, { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: de.eq.heading })).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __marker: number }).__marker)).toBe(1);
  });

  test('US-009/AK-9: German and French catalogs of texts have the same keys (check.sh stage 25 backs this)', () => {
    const flat = (o: unknown, p = ''): string[] =>
      Object.entries(o as Record<string, unknown>).flatMap(([k, v]) =>
        typeof v === 'object' && v ? flat(v, `${p}${k}.`) : [`${p}${k}`],
      );
    expect(flat(fr.eq).sort()).toEqual(flat(de.eq).sort());
  });

  test('US-009/AK-9: demo catalog in French: section translated, designation untouched', async ({
    page,
  }) => {
    await openDemo(page, demoShared, 'fr');
    const sec = section(page, 'fr');
    await expect(sec.getByText(fr.eq.note, { exact: true })).toBeVisible();
    for (const s of systemsOf(demoShared))
      await expect(
        sec.locator('dd', { hasText: valuesIn(demoShared, s).join(', ') }),
      ).toBeVisible();
  });

  for (const width of [320, 375, 430]) {
    for (const lang of ['de', 'fr'] as const) {
      test(`US-009/AK-4: touch targets >= 44 px and 8 px gap at ${width} px (${lang}, fixture)`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await openFixture(page, fxMulti, lang);
        const links = section(page, lang).getByRole('link');
        const n = await links.count();
        expect(n).toBe(sameGroups(fixture, fxMulti).reduce((s, g) => s + g.others.length, 0));
        for (let i = 0; i < n; i++) {
          const box = (await links.nth(i).boundingBox())!;
          expect(box.width, `link ${i} width`).toBeGreaterThanOrEqual(43.5);
          expect(box.height, `link ${i} height`).toBeGreaterThanOrEqual(43.5);
        }
        await expectTouchTargets(page);
      });
    }

    test(`US-009/AK-10: no horizontal scrolling at ${width} px and text size 200 % (fixture)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await openFixture(page, fxMulti);
      await forceWideFont(page, 200);
      await expect(section(page).getByRole('link').first()).toBeVisible();
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      // the links stay tappable and are not clipped at the right edge
      const links = section(page).getByRole('link');
      for (let i = 0; i < (await links.count()); i++) {
        const box = (await links.nth(i).boundingBox())!;
        expect(box.x + box.width, `link ${i} right edge`).toBeLessThanOrEqual(width + 0.5);
        expect(box.height).toBeGreaterThanOrEqual(43.5);
      }
    });

    test(`US-009/AK-10: no horizontal scrolling at ${width} px, 200 % and French (fixture)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await openFixture(page, fxMulti, 'fr');
      await forceWideFont(page, 200);
      await expect(section(page, 'fr').getByRole('link').first()).toBeVisible();
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });

    test(`US-009/AK-10: no horizontal scrolling at ${width} px and 200 % (demo catalog)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await openDemo(page, demoShared);
      await forceWideFont(page, 200);
      await expect(section(page).getByRole('link').first()).toBeVisible();
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }

  for (const width of [320, 375]) {
    test(`US-009/AK-10: longest number and short name of the demo catalog wrap at ${width} px and 200 % (fixture copy)`, async ({
      page,
    }) => {
      const longest = (key: 'name' | 'number') =>
        [...demo.materials].sort((a, b) => b[key].length - a[key].length)[0]![key];
      const copy = JSON.parse(fixtureText) as Catalog;
      const other = byId(copy, 'test-304-variant');
      other.name = longest('name');
      other.number = longest('number');
      for (const id of ['1.4301', 'test-304-variant'])
        byId(copy, id).designations = [{ system: 'AISI', value: 'X5CrNiMoCuWN25-7-4' }];
      await serveCatalog(page, JSON.stringify(copy));
      await page.setViewportSize({ width, height: 800 });
      await page.goto(detailUrl(byId(copy, '1.4301')));
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await forceWideFont(page, 200);
      await expect(section(page).getByRole('link', { name: linkLabel('de', other) })).toBeVisible();
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }
  for (const width of [320]) {
    for (const lang of ['de', 'fr'] as const) {
      test(`US-009/AK-10: 60 characters without break opportunity wrap at ${width} px and 200 % (${lang}, fixture copy)`, async ({
        page,
      }) => {
        const copy = JSON.parse(fixtureText) as Catalog;
        const other = byId(copy, 'test-304-variant');
        other.name = 'N'.repeat(60);
        other.number = '9'.repeat(60);
        for (const id of ['1.4301', 'test-304-variant'])
          byId(copy, id).designations = [{ system: 'AISI', value: 'X5CrNiMoCuWN25-7-4' }];
        await serveCatalog(page, JSON.stringify(copy));
        await page.setViewportSize({ width, height: 800 });
        await page.goto(detailUrl(byId(copy, '1.4301')));
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        if (lang === 'fr') await frenchOn(page);
        await forceWideFont(page, 200);
        const link = section(page, lang).getByRole('link', { name: linkLabel(lang, other) });
        await expect(link).toBeVisible();
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
        const box = (await link.boundingBox())!;
        expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
        expect(box.height).toBeGreaterThanOrEqual(43.5);
      });
    }
  }
});
