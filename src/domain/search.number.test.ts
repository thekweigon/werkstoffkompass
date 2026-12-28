import { describe, expect, it } from 'vitest';
import { parseCatalog } from '../catalog';
import realCatalog from '../../public/data/catalog.json';
import small from '../test/fixtures/small.catalog.json';
import type { Material } from './catalog';
import { applyQuery } from './filter';
import { matchesTerm, normalizeTerm } from './search';
import { sortMaterials } from './sort';

// US-002/AK-12 to AK-15: a dotted number spelling searches only material numbers, as a prefix.
const catalog = parseCatalog(small);
const real = parseCatalog(realCatalog);
const byId = (id: string) => catalog.materials.find((m) => m.id === id)!;
const nrm = normalizeTerm;
const prefixHits = (pool: readonly Material[], term: string) =>
  pool.filter((m) => nrm(m.number).startsWith(nrm(term)));
// A material that matches "14" only via a designation (derived from the data).
const designationOnly = real.materials.find(
  (m) =>
    !nrm(m.number).startsWith('14') &&
    (m.designations ?? []).some((d) => nrm(d.value).includes('14')),
)!;

describe('matchesTerm, material-number spelling', () => {
  it('US-002/AK-12: "1.4" finds exactly the numbers starting with 1.4, nothing via designations', () => {
    expect(designationOnly).toBeDefined();
    const hits = real.materials.filter((m) => matchesTerm(m, '1.4'));
    expect(hits).toEqual(prefixHits(real.materials, '1.4'));
    expect(hits.length).toBeGreaterThan(0);
    expect(hits).not.toContain(designationOnly);
    // the substring rule without dot would have matched it
    expect(matchesTerm(designationOnly, '14')).toBe(true);
  });

  it('US-002/AK-12: spaces inside and around the term are ignored; prefix may be longer', () => {
    const m = byId('1.4301');
    expect(matchesTerm(m, '1.4 301')).toBe(true);
    expect(matchesTerm(m, '  1.4  ')).toBe(true);
    expect(matchesTerm(m, '1.43')).toBe(true);
    expect(matchesTerm(m, '1.4301')).toBe(true);
    expect(matchesTerm(byId('1.4404'), '1.4 301')).toBe(false);
  });

  it('US-002/AK-12: the match is a prefix, not a substring, of the normalized number', () => {
    const m = byId('1.4301');
    expect(matchesTerm(m, '4.30')).toBe(false);
    expect(matchesTerm(m, '0.1')).toBe(false);
  });

  it('US-002/AK-12: "1." matches numbers with prefix "1" (normalized)', () => {
    const hits = real.materials.filter((m) => matchesTerm(m, '1.'));
    expect(hits).toEqual(prefixHits(real.materials, '1'));
    expect(hits.length).toBeGreaterThan(0);
  });

  it('US-002/AK-13: terms without dot keep the substring rule over number, name, designations', () => {
    const d = designationOnly.designations!.find((x) => nrm(x.value).includes('14'))!;
    expect(matchesTerm(designationOnly, d.value)).toBe(true);
    expect(matchesTerm(designationOnly, '14')).toBe(true);
    expect(matchesTerm(byId('1.4301'), '14301')).toBe(true);
    expect(matchesTerm(byId('1.4301'), '304')).toBe(true);
  });

  it('US-002/AK-14: leading dot or letters keep the old rule', () => {
    const m = byId('1.4301');
    expect(matchesTerm(m, '.43')).toBe(true);
    expect(matchesTerm(m, 'x5.crni')).toBe(true);
    expect(matchesTerm(byId('1.4404'), 'x5.crni')).toBe(false);
    expect(matchesTerm(byId('1.0570'), 'x5.crni')).toBe(false);
  });

  it('US-002/AK-14: "." alone normalizes to empty and matches everything like AK-8', () => {
    for (const m of catalog.materials) {
      expect(matchesTerm(m, '.')).toBe(true);
      expect(matchesTerm(m, ' . . ')).toBe(true);
    }
  });

  it('US-002/AK-15: combines with group, element and norm system filters by AND', () => {
    const sorted = sortMaterials(real.materials, real.groups);
    const system = 'AISI';
    const query = {
      term: '1.4',
      group: 'stainless-steel' as const,
      element: 'Mo' as const,
      system,
    };
    const expected = sorted.filter(
      (m) =>
        nrm(m.number).startsWith('14') &&
        m.group === query.group &&
        m.composition.some((c) => c.element === query.element) &&
        (m.designations ?? []).some((d) => d.system === system),
    );
    expect(expected.length).toBeGreaterThan(0);
    expect(applyQuery(sorted, query).map((m) => m.id)).toEqual(expected.map((m) => m.id));
    expect(applyQuery(sorted, { term: '1.4', system })).not.toContain(designationOnly);
    expect(applyQuery(sorted, { term: '1.9' })).toEqual([]);
  });
});
