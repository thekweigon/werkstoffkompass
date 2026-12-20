// The only place that formats numbers (guard G3, ADR-0003). The language comes from the app, never from the device.
import type { ContentKind } from '../domain/composition';
import type { Translate } from './translate';

const cache = new Map<string, Intl.NumberFormat>();

function numberFormat(lang: string): Intl.NumberFormat {
  let nf = cache.get(lang);
  if (!nf) {
    nf = new Intl.NumberFormat(lang, { maximumFractionDigits: 3 });
    cache.set(lang, nf);
  }
  return nf;
}

/** Formats a number by the rules of the app language, e.g. 0.07 -> "0,07" (de, fr). */
export function formatNumber(value: number, lang: string): string {
  return numberFormat(lang).format(value);
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const dateCache = new Map<string, Intl.DateTimeFormat>();

/** Formats an ISO date "YYYY-MM-DD" by the rules of the app language (dateStyle long, UTC); invalid input -> "". */
export function formatDate(isoDate: string, lang: string): string {
  const m = ISO_DATE.exec(isoDate);
  if (!m) return '';
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  // Reject dates that roll over (e.g. 2026-02-31).
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) {
    return '';
  }
  let df = dateCache.get(lang);
  if (!df) {
    df = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' });
    dateCache.set(lang, df);
  }
  return df.format(date);
}

/** Formats a count (e.g. number of hits) by the rules of the app language. */
export function formatCount(n: number, lang: string): string {
  return numberFormat(lang).format(Math.trunc(n));
}

/** Formats the content of an alloying element: "0,07 – 0,12", "≤ 0,07", "≥ 10,5", "18" or the base-element text. */
export function formatContent(k: ContentKind, lang: string, t: Translate): string {
  switch (k.kind) {
    case 'range':
      return `${formatNumber(k.min, lang)} – ${formatNumber(k.max, lang)}`;
    case 'max':
      return `≤ ${formatNumber(k.max, lang)}`;
    case 'min':
      return `≥ ${formatNumber(k.min, lang)}`;
    case 'fixed':
      return formatNumber(k.value, lang);
    case 'balance':
      return t('detail:content.balance');
  }
}
