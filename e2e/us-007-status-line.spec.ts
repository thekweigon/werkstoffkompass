import { expect, test, type Page } from '@playwright/test';
import { expectNoA11yViolations } from './support/a11y';
import { failCatalog, serveCatalog } from './support/catalog';
import {
  LANGS,
  type Lang,
  catalogLinePrefix,
  dateLine,
  expectedCatalogLine,
  markSession,
  norm,
  offlineHint,
  readJson,
  readText,
  selectLanguage,
  sessionState,
  texts,
  textOf,
} from './support/status';
import { expectTouchTargets } from './support/touch-targets';
import { forceWideFont, horizontalOverflow } from './support/wide-font';

// Task US-007/T2: acceptance tests of the status line against `vite preview` (no service worker, no offline server).
// The offline cases (AK-3, AK-4 and the hint in AK-7/AK-8) live in e2e/offline-us-007.spec.ts.
// Expected texts come from the locale files, the date from Intl and the catalog data, never hard-coded.
// The device language is deliberately NOT German: the status line must follow the app language (AK-1).
test.use({ locale: 'it-IT' });

/** NFR-10: a loading catalog gives up within 10 s; the loading state is checked well before that. */
const LOADING_VISIBLE_MS = 5000;

type Catalog = { catalogVersion: string; materials: unknown[] };
const delivered = readJson<Catalog>('public/data/catalog.json');
const emptyText = readText('src/test/fixtures/empty.catalog.json');
const withDate = (iso: string): string =>
  JSON.stringify({ ...JSON.parse(readText('public/data/catalog.json')), catalogVersion: iso });
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const listLinks = (page: Page) => page.locator('main a[href^="#/material/"]');

async function openReady(page: Page, lang: Lang = 'de') {
  await page.goto('/');
  await expect(listLinks(page)).toHaveCount(delivered.materials.length);
  if (lang !== 'de') await selectLanguage(page, lang);
}

test.describe('US-007 status line: date and language', () => {
  for (const lang of LANGS) {
    test(`US-007/AK-1: status line shows the catalog date in the app language (${lang}), device language it-IT`, async ({
      page,
    }) => {
      await openReady(page, lang);
      const line = dateLine(page);
      await expect(line).toBeVisible();
      const expected = expectedCatalogLine(lang, delivered.catalogVersion);
      expect(await textOf(line)).toBe(expected);
      // not the device format (it-IT: "9 dicembre 2026")
      const device = norm(
        new Intl.DateTimeFormat('it-IT', { dateStyle: 'long', timeZone: 'UTC' }).format(
          new Date(`${delivered.catalogVersion}T00:00:00Z`),
        ),
      );
      expect(expected).not.toContain(device);
      expect(await textOf(line)).not.toContain('undefined');
    });
  }

  for (const timezoneId of ['Pacific/Kiritimati', 'America/Los_Angeles']) {
    test(`US-007/AK-1: the date is the delivered day, independent of the device time zone (${timezoneId})`, async ({
      browser,
    }) => {
      const context = await browser.newContext({ locale: 'it-IT', timezoneId });
      const page = await context.newPage();
      await page.goto('/');
      await expect(listLinks(page)).toHaveCount(delivered.materials.length);
      expect(await textOf(dateLine(page))).toBe(
        expectedCatalogLine('de', delivered.catalogVersion),
      );
      await context.close();
    });
  }

  test('US-007/AK-1: the date comes from the catalog (another catalogVersion gives another text)', async ({
    page,
  }) => {
    const other = '2027-01-31';
    expect(other).not.toBe(delivered.catalogVersion);
    await serveCatalog(page, withDate(other));
    await page.goto('/');
    await expect(listLinks(page)).toHaveCount(delivered.materials.length);
    expect(await textOf(dateLine(page))).toBe(expectedCatalogLine('de', other));
  });

  test('US-007/AK-2: switching the language changes label and date format without reload', async ({
    page,
  }) => {
    await openReady(page);
    await markSession(page);
    const before = await sessionState(page);
    const seen: string[] = [];
    for (const [lang, from] of [
      ['fr', 'de'],
      ['de', 'fr'],
    ] as const) {
      await selectLanguage(page, lang, from);
      await expect(dateLine(page)).toHaveText(
        new RegExp(
          escapeRe(expectedCatalogLine(lang, delivered.catalogVersion)).replace(
            / /g,
            '[\\s\\u00a0\\u202f]',
          ),
        ),
      );
      seen.push(await textOf(dateLine(page)));
    }
    expect(seen[0]).not.toBe(seen[1]);
    expect(seen[0]).toBe(expectedCatalogLine('fr', delivered.catalogVersion));
    expect(seen[1]).toBe(expectedCatalogLine('de', delivered.catalogVersion));
    // no reload: same document, same navigation entry
    expect(await sessionState(page)).toEqual(before);
  });

  test('US-007/AK-5: with a working network the offline hint is empty (region stays in the DOM)', async ({
    page,
  }) => {
    await openReady(page);
    await expect(offlineHint(page)).toHaveCount(1);
    await expect(offlineHint(page)).toBeEmpty();
    for (const lang of LANGS) {
      await expect(page.getByText(texts(lang).offline.offlineHint)).toHaveCount(0);
    }
  });
});

test.describe('US-007 status line: no status line without a usable catalog', () => {
  const noLine = async (page: Page) => {
    for (const lang of LANGS) {
      expect(norm(await page.locator('body').innerText())).not.toContain(catalogLinePrefix(lang));
    }
    await expect(offlineHint(page)).toHaveCount(0);
    expect(await page.locator('body').innerText()).not.toContain('undefined');
  };

  test('US-007/AK-6: while the catalog loads there is no status line', async ({ page }) => {
    await failCatalog(page, 'timeout');
    await page.goto('/');
    await expect(page.getByText(texts('de').status.loading as unknown as string)).toBeVisible({
      timeout: LOADING_VISIBLE_MS,
    });
    await noLine(page);
  });

  test('US-007/AK-6: an unloadable catalog shows the error and no status line', async ({
    page,
  }) => {
    await failCatalog(page, 'http');
    await page.goto('/');
    await expect(page.getByRole('alert')).toContainText(
      (texts('de').status.error as unknown as { title: string }).title,
    );
    await noLine(page);
  });

  test('US-007/AK-6: an unparsable catalog shows the error and no status line', async ({
    page,
  }) => {
    await failCatalog(page, 'format');
    await page.goto('/');
    await expect(page.getByRole('alert')).toBeVisible();
    await noLine(page);
  });

  test('US-007/AK-6: an empty catalog shows the empty view and no status line', async ({
    page,
  }) => {
    await serveCatalog(page, emptyText);
    await page.goto('/');
    await expect(
      page.getByText((texts('de').status.empty as unknown as { title: string }).title),
    ).toBeVisible();
    await noLine(page);
  });

  test('US-007/AK-6: an unusable date never shows "undefined" or an empty date', async ({
    page,
  }) => {
    await serveCatalog(page, withDate('gestern'));
    await page.goto('/');
    // either the catalog is rejected (error) or shown without a date line: both are fine, "undefined" never
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(
      page.getByRole('alert').or(page.getByText(texts('de').updates.check.action)),
    ).toBeVisible();
    await noLine(page);
  });
});

test.describe('US-007 status line: live region, contrast, size', () => {
  test('US-007/AK-7: the hint is an always-present polite live region', async ({ page }) => {
    await openReady(page);
    await expect(offlineHint(page)).toHaveAttribute('aria-live', 'polite');
  });

  for (const lang of LANGS) {
    for (const colorScheme of ['light', 'dark'] as const) {
      test(`US-007/AK-7: no WCAG 2.2 AA violation (contrast >= 4.5:1) with status line (${lang}, ${colorScheme})`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme });
        await openReady(page, lang);
        await expect(dateLine(page)).toBeVisible();
        await expectNoA11yViolations(page);
      });
    }
  }

  for (const width of [320, 375, 390, 430]) {
    for (const lang of LANGS) {
      test(`US-007/AK-8: ${width} px, text 200 %: no horizontal scrolling, targets >= 44 px (${lang})`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 700 });
        await page.goto('/');
        await expect(listLinks(page)).toHaveCount(delivered.materials.length);
        if (lang !== 'de') await selectLanguage(page, lang);
        await forceWideFont(page, 200);
        await expect(dateLine(page)).toBeVisible();
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
        // the status line itself stays inside the viewport
        const box = (await dateLine(page).boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
        await expectTouchTargets(page);
      });
    }
  }
});
