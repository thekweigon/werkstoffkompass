import { describe, expect, it } from 'vitest';
import { parseCatalog } from '../catalog';
import small from '../test/fixtures/small.catalog.json';
import { matchesTerm, normalizeTerm } from './search';

const catalog = parseCatalog(small);
const byId = (id: string) => catalog.materials.find((m) => m.id === id)!;
const stainless = catalog.materials.find((m) => m.group === 'stainless-steel')!;

describe('normalizeTerm', () => {
  it('US-002/AK-2: ignores case, whitespace, dots and hyphens', () => {
    expect(normalizeTerm(' X5CrNi 18-10 ')).toBe('x5crni1810');
    expect(normalizeTerm('1.4301')).toBe('14301');
    expect(normalizeTerm('EN AW-6082')).toBe('enaw6082');
    expect(normalizeTerm('A\tB\nC')).toBe('abc');
  });

  it('US-002/AK-8: only whitespace normalizes to the empty string', () => {
    expect(normalizeTerm('   ')).toBe('');
    expect(normalizeTerm('')).toBe('');
  });
});

describe('matchesTerm', () => {
  it('US-002/AK-1: matches number, name and designation value as substrings', () => {
    expect(matchesTerm(stainless, stainless.number.slice(1, 4))).toBe(true);
    expect(matchesTerm(stainless, stainless.name.slice(2, 6))).toBe(true);
    const d = stainless.designations![0]!;
    expect(matchesTerm(stainless, d.value)).toBe(true);
    expect(matchesTerm(stainless, `${d.system} ${d.value}`)).toBe(true);
  });

  it('US-002/AK-1: does not match unrelated text or other fields (standard, group)', () => {
    expect(matchesTerm(stainless, 'zzzz')).toBe(false);
    expect(matchesTerm(stainless, stainless.standard)).toBe(false);
    expect(matchesTerm(stainless, stainless.group)).toBe(false);
  });

  it('US-002/AK-2: "14301" and "x5crni1810" find the same material as the standard spelling', () => {
    const m = byId('1.4301');
    for (const term of [
      '14301',
      '1.4301',
      'x5crni1810',
      'X5CrNi18-10',
      ' x5 crni 18 10 ',
      'aisi304',
    ]) {
      expect(matchesTerm(m, term)).toBe(true);
    }
    expect(matchesTerm(byId('1.4404'), '14301')).toBe(false);
  });

  it('US-002/AK-8: empty and whitespace-only terms match every material', () => {
    for (const m of catalog.materials) {
      expect(matchesTerm(m, '')).toBe(true);
      expect(matchesTerm(m, '  ')).toBe(true);
    }
  });

  it('US-002/AK-1: a material without designations still matches on number and name', () => {
    const m = byId('1.0570');
    expect(m.designations).toBeUndefined();
    expect(matchesTerm(m, 's355')).toBe(true);
    expect(matchesTerm(m, 'aisi')).toBe(false);
  });
});
