import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';

// Shared helpers for the acceptance tests of US-007 (status line), US-008 (update notices) and US-020 (sign-in needed).
// Texts always come from the locale files; dates are computed with Intl, nothing is hard-coded.

export interface Tree {
  [key: string]: Tree & string;
}
export const readText = (file: string): string =>
  readFileSync(resolve(process.cwd(), file), 'utf8');
export const readJson = <T>(file: string): T => JSON.parse(readText(file)) as T;

export type Lang = 'de' | 'fr' | 'en';
export const LANGS: Lang[] = ['de', 'fr', 'en'];

/** NBSP (U+00A0) and narrow NBSP (U+202F) become a plain space, runs of whitespace collapse. */
export const norm = (s: string | null | undefined): string =>
  (s ?? '')
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const texts = (lang: Lang) => ({
  offline: readJson<{ catalogVersion: string; offlineHint: string; authHint: string }>(
    `src/i18n/locales/${lang}/offline.json`,
  ),
  updates: readJson<{
    appUpdate: { text: string; action: string };
    catalogUpdate: { text: string; action: string };
    check: Record<
      'action' | 'checking' | 'current' | 'updated' | 'offline' | 'failed' | 'retry' | 'auth',
      string
    >;
  }>(`src/i18n/locales/${lang}/updates.json`),
  search: readJson<Tree>(`src/i18n/locales/${lang}/search.json`),
  detail: readJson<Tree>(`src/i18n/locales/${lang}/detail.json`),
  status: readJson<{
    loading: string;
    error: Record<'title' | 'network' | 'http' | 'timeout' | 'format' | 'retry', string>;
    empty: { title: string; hint: string };
    auth: { title: string; hint: string; action: string };
  }>(`src/i18n/locales/${lang}/status.json`),
  overview: readJson<{ title: string }>(`src/i18n/locales/${lang}/overview.json`),
  language: readJson<{ label: string }>(`src/i18n/locales/${lang}/language.json`),
  meta: readJson<{ nativeName: string }>(`src/i18n/locales/${lang}/meta.json`),
});

/** Expected status line text: the template of the locale file with the date formatted by Intl (not by the app). */
export function expectedCatalogLine(lang: Lang, isoDate: string): string {
  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
  return norm(texts(lang).offline.catalogVersion.replace('{date}', date));
}

/** The fixed part of the status line before the date (e.g. "Katalogstand :"), used for "is not shown" checks. */
export function catalogLinePrefix(lang: Lang): string {
  return norm(texts(lang).offline.catalogVersion.split('{date}')[0]);
}

export const checkResult = (page: Page) => page.getByTestId('check-result');
export const offlineHint = (page: Page) => page.getByTestId('offline-hint');
export const resultCount = (page: Page) => page.getByTestId('result-count');
/** The date line sits right above the always-present hint region (same container). */
export const dateLine = (page: Page) => offlineHint(page).locator('xpath=preceding-sibling::p');

export const textOf = async (loc: ReturnType<Page['locator']>): Promise<string> =>
  norm(await loc.textContent());

export async function selectLanguage(page: Page, lang: Lang, from: Lang = 'de'): Promise<void> {
  await page
    .locator('header[data-slot="app-header"]')
    .getByRole('group', { name: texts(from).language.label })
    .getByRole('button', { name: texts(lang).meta.nativeName })
    .click();
}

// ---- time and lifecycle triggers -------------------------------------------------------------------------------

/**
 * Lets the page's clock run ahead on demand (before the first navigation). Automatic checks are throttled to once
 * per minute (ADR-0009); `resume`/`comeOnline` skip that minute instead of waiting for it.
 */
export async function installClockSkew(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const real = Date.now.bind(Date);
    let skew = 0;
    Date.now = () => real() + skew;
    (window as unknown as { __skewBy: (ms: number) => void }).__skewBy = (ms) => {
      skew += ms;
    };
  });
}
const THROTTLE_SKIP_MS = 61_000;
/** The app returns to the foreground (visibilitychange with state "visible"). */
export const resume = (page: Page): Promise<void> =>
  page.evaluate((ms) => {
    (window as unknown as { __skewBy: (ms: number) => void }).__skewBy(ms);
    document.dispatchEvent(new Event('visibilitychange'));
  }, THROTTLE_SKIP_MS);
/** The browser reports the connection is back (window 'online' event; only a trigger, never the decision). */
export const comeOnline = (page: Page): Promise<void> =>
  page.evaluate((ms) => {
    (window as unknown as { __skewBy: (ms: number) => void }).__skewBy(ms);
    window.dispatchEvent(new Event('online'));
  }, THROTTLE_SKIP_MS);

/** Marks the document and remembers the navigation entries: a reload would lose the mark / change the entry. */
export async function markSession(page: Page): Promise<void> {
  await page.evaluate(() => {
    (window as unknown as { __session: string }).__session = 'same-document';
  });
}
export const sessionState = (page: Page) =>
  page.evaluate(() => {
    const entries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    return {
      mark: (window as unknown as { __session?: string }).__session ?? null,
      count: entries.length,
      start: entries.map((e) => Math.round(e.startTime + performance.timeOrigin)),
    };
  });

// ---- announcements (live regions) ------------------------------------------------------------------------------

export interface Announcement {
  /** data-testid, role or the text of the region (stable name for assertions). */
  region: string;
  text: string;
  live: string;
}

/**
 * Records every time an effective live region (aria-live polite/assertive, role status/alert, aria-live="off"
 * switches it off) gets new, non-empty text. This is what a screen reader would be asked to say.
 */
export async function startAnnouncementLog(page: Page): Promise<void> {
  await page.evaluate(() => {
    type W = { __announce?: { region: string; text: string; live: string }[] };
    const w = window as unknown as W;
    const log: { region: string; text: string; live: string }[] = [];
    w.__announce = log;
    const lastText = new WeakMap<Element, string>();
    const SELECTOR = '[aria-live],[role="status"],[role="alert"]';
    const liveOf = (el: Element): string => {
      const explicit = el.getAttribute('aria-live');
      if (explicit !== null) return explicit;
      return el.getAttribute('role') === 'alert' ? 'assertive' : 'polite';
    };
    const regionName = (el: Element, text: string) =>
      el.getAttribute('data-testid') ?? `${el.getAttribute('role') ?? 'live'}:${text}`;
    const regionsOf = (node: Node): Element[] => {
      const el = node instanceof Element ? node : node.parentElement;
      if (!el) return [];
      const found = new Set<Element>();
      const closest = el.closest(SELECTOR);
      if (closest) found.add(closest);
      el.querySelectorAll(SELECTOR).forEach((e) => found.add(e));
      return [...found];
    };
    const visit = (region: Element) => {
      const text = (region.textContent ?? '').replace(/\s+/g, ' ').trim();
      const live = liveOf(region);
      const previous = lastText.get(region) ?? '';
      lastText.set(region, text);
      if (live === 'off' || text === '' || text === previous) return;
      log.push({ region: regionName(region, text), text, live });
    };
    new MutationObserver((records) => {
      const touched = new Set<Element>();
      for (const r of records) {
        regionsOf(r.target).forEach((e) => touched.add(e));
        r.addedNodes.forEach((n) => regionsOf(n).forEach((e) => touched.add(e)));
      }
      touched.forEach(visit);
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
    // Initial texts are not announcements.
    document.querySelectorAll(SELECTOR).forEach((e) => {
      lastText.set(e, (e.textContent ?? '').replace(/\s+/g, ' ').trim());
    });
  });
}
export const announcements = (page: Page): Promise<Announcement[]> =>
  page.evaluate(() => (window as unknown as { __announce?: Announcement[] }).__announce ?? []);
/** Announcements without the hit counter (it follows the list, not the update trigger). */
export async function statusAnnouncements(page: Page): Promise<Announcement[]> {
  return (await announcements(page)).filter((a) => a.region !== 'result-count');
}

/** No interactive element is covered by another element (notices never overlay controls, US-008/AK-10). */
export async function coveredControls(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    document
      .querySelectorAll<HTMLElement>('a, button, input, select, [role=button]')
      .forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        const x = r.x + r.width / 2;
        const y = r.y + r.height / 2;
        if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return;
        const top = document.elementFromPoint(x, y);
        if (top && top !== el && !el.contains(top) && !top.contains(el)) {
          out.push(
            `${el.tagName} "${(el.textContent ?? '').trim().slice(0, 30)}" covered by ${top.tagName}`,
          );
        }
      });
    return out;
  });
}
