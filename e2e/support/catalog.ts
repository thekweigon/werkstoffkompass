import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';

/** Glob matching the catalog request regardless of base path or query string. */
const CATALOG_URL_PATTERN = '**/data/catalog.json*';

export type CatalogFailMode = 'network' | 'http' | 'timeout' | 'format';

/** Reads the delivered catalog so expectations are derived from data, not hard-coded (CLAUDE.md test rules). */
export function readDeliveredCatalog(): {
  catalogVersion: string;
  materials: {
    id: string;
    number: string;
    name: string;
    group: string;
    composition: { element: string; max?: number }[];
  }[];
} {
  const file = resolve(process.cwd(), 'public/data/catalog.json');
  return JSON.parse(readFileSync(file, 'utf8')) as ReturnType<typeof readDeliveredCatalog>;
}

/** Answers the catalog request with the given JSON text instead of the delivered file. */
export async function serveCatalog(page: Page, json: string): Promise<void> {
  await page.route(CATALOG_URL_PATTERN, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: json }),
  );
}

/** Makes the catalog request fail: network error, HTTP 500, never answering, or unparsable body. */
export async function failCatalog(page: Page, mode: CatalogFailMode): Promise<void> {
  await page.route(CATALOG_URL_PATTERN, (route) => {
    switch (mode) {
      case 'network':
        return route.abort('failed');
      case 'http':
        return route.fulfill({ status: 500, body: 'error' });
      case 'format':
        return route.fulfill({ status: 200, contentType: 'application/json', body: '{"nope":' });
      case 'timeout':
        // Intentionally never answered; the app must give up on its own (NFR-10).
        return new Promise<void>(() => {});
    }
  });
}
