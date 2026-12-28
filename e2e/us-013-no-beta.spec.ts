import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// Task US-013/T1: regression, there is no visible beta hint in the app, neither in German nor in French,
// whatever the status of French is (AK-4). The UI does not change with this story.
type Lang = 'de' | 'fr';
const readJson = <T>(file: string): T =>
  JSON.parse(readFileSync(resolve(process.cwd(), file), 'utf8')) as T;
const nativeName = (l: Lang) =>
  readJson<{ nativeName: string }>(`src/i18n/locales/${l}/meta.json`).nativeName;
const catalog = readJson<{ materials: { id: string }[] }>('public/data/catalog.json');
const BETA = /\bb(?:ê|e)ta\b/i;

const pages = [
  ['overview', '/'],
  ['detail', `/material/${encodeURIComponent(catalog.materials[0].id)}`],
] as const;

async function visibleText(page: Page) {
  const body = await page.locator('body').innerText();
  const labels = await page.evaluate(() =>
    [...document.querySelectorAll('[aria-label],[title],[alt]')].map(
      (e) =>
        `${e.getAttribute('aria-label') ?? ''} ${e.getAttribute('title') ?? ''} ${e.getAttribute('alt') ?? ''}`,
    ),
  );
  return [body, ...labels, await page.title()].join('\n');
}

test.describe('no beta hint', () => {
  test.use({ locale: 'de-DE' });
  for (const [name, hash] of pages) {
    for (const l of ['de', 'fr'] as Lang[]) {
      test(`US-013/AK-4: ${name} in ${l} shows no beta hint`, async ({ page }) => {
        await page.goto(`/#${hash}`);
        await expect(page.locator('main')).toBeVisible();
        if (l === 'fr') {
          await page
            .getByRole('group')
            .getByRole('button', { name: nativeName('fr') })
            .click();
          await expect.poll(() => page.evaluate(() => document.documentElement.lang)).toBe('fr');
        }
        // Wait for the content first, so the text check does not run on an empty page.
        if (name === 'overview') await expect(page.locator('main li').first()).toBeVisible();
        else await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        expect(await visibleText(page)).not.toMatch(BETA);
      });
    }
  }
});
