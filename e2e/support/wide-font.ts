import type { Page } from '@playwright/test';

/**
 * Simulates wide fallback fonts (e.g. CI runners) and enlarged text (default 120 %, e.g. iPhone SE with larger type).
 * Uses a constructed stylesheet because the app's CSP blocks inline <style> elements.
 */
export async function forceWideFont(page: Page, percent = 120): Promise<void> {
  await page.evaluate((pct) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(
      `html { font-size: ${pct}% !important; } body, button, input, select { font-family: "DejaVu Sans", Verdana, sans-serif !important; }`,
    );
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }, percent);
}

/** Horizontal overflow of the document in px (<= 0 means none). */
export function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}
