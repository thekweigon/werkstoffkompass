import { expect, test } from '@playwright/test';

// Task US-001/T1: the built app starts and sets the document language.
test('app starts and html[lang] is set (US-001/T1)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('#root')).toBeAttached();
  await expect(page.locator('main')).toBeAttached();
  await expect(page.locator('html')).toHaveAttribute('lang', /^[a-z]{2}/);
  expect(errors).toEqual([]);
});
