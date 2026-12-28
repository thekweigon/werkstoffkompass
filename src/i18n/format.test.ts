import { describe, expect, it } from 'vitest';
import { defaultRegistry } from './defaultRegistry';
import { formatContent, formatDate, formatNumber } from './format';
import { createTranslate } from './translate';

describe('formatContent', () => {
  for (const lang of ['de', 'fr']) {
    const t = createTranslate(defaultRegistry, lang, { strict: true });
    const n = (v: number) => formatNumber(v, lang);

    it(`US-003/AK-2: formats range, max, min and fixed values for ${lang}`, () => {
      expect(formatContent({ kind: 'range', min: 0.07, max: 0.12 }, lang, t)).toBe(
        `${n(0.07)} – ${n(0.12)}`,
      );
      expect(formatContent({ kind: 'max', max: 0.07 }, lang, t)).toBe(`≤ ${n(0.07)}`);
      expect(formatContent({ kind: 'min', min: 10.5 }, lang, t)).toBe(`≥ ${n(10.5)}`);
      expect(formatContent({ kind: 'fixed', value: 18 }, lang, t)).toBe(n(18));
    });

    it(`US-003/AK-2: the base element shows the translated text for ${lang}`, () => {
      const text = formatContent({ kind: 'balance' }, lang, t);
      expect(text).toBe(t('detail:content.balance'));
      expect(text).not.toBe('');
    });
  }

  it('US-003/AK-2: uses the decimal comma in German', () => {
    const t = createTranslate(defaultRegistry, 'de', { strict: true });
    expect(formatContent({ kind: 'range', min: 0.07, max: 0.12 }, 'de', t)).toBe('0,07 – 0,12');
  });
});

describe('formatDate', () => {
  for (const lang of ['de', 'fr']) {
    it(`US-007/AK-1: formats an ISO date by the rules of ${lang} (long, UTC)`, () => {
      const expected = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(
        new Date(Date.UTC(2026, 11, 9)),
      );
      expect(formatDate('2026-12-09', lang)).toBe(expected);
      expect(formatDate('2026-12-09', lang)).toContain('2026');
    });
  }

  it('US-007/AK-6: invalid input gives an empty string', () => {
    for (const bad of ['', 'gestern', '2026-13-01', '2026-02-31', '2026-12-09T00:00:00Z']) {
      expect(formatDate(bad, 'de')).toBe('');
    }
  });
});
