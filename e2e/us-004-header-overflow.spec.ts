import { expect, test } from '@playwright/test';
import { readDeliveredCatalog } from './support/catalog';
import { expectTouchTargets } from './support/touch-targets';
import { forceWideFont, horizontalOverflow } from './support/wide-font';

// US-004/AK-10 (switcher reachable, >= 44 px) with NFR-03/NFR-08 and WCAG 1.4.4/1.4.10:
// the page must not scroll horizontally at 320 px, also with wide fonts and text enlarged to 200 %.
const first = readDeliveredCatalog().materials[0]!;
const views = [
  ['overview', '/#/'],
  ['detail', `/#/material/${encodeURIComponent(first.id)}`],
] as const;

for (const [lang, locale] of [
  ['de', 'de-DE'],
  ['fr', 'fr-FR'],
  ['en', 'en-US'],
] as const) {
  test.describe(`header overflow (${lang})`, () => {
    test.use({ locale });
    for (const [view, url] of views) {
      for (const percent of [120, 200]) {
        test(`US-004/AK-10: no horizontal page overflow at 320 px, ${percent} % text, ${view} (${lang})`, async ({
          page,
        }) => {
          await page.setViewportSize({ width: 320, height: 800 });
          await page.goto(url);
          await expect(page.locator('main')).toBeVisible();
          await expect(page.getByRole('group').first()).toBeVisible();
          await forceWideFont(page, percent);
          expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
          await expectTouchTargets(page);
        });
      }
    }
  });
}
