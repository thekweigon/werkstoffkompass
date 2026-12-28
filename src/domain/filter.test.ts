import { describe, expect, it } from 'vitest';
import { parseCatalog } from '../catalog';
import small from '../test/fixtures/small.catalog.json';
import { applyQuery, availableElements, availableGroups, availableSystems } from './filter';
import { matchesTerm } from './search';
import { sortMaterials } from './sort';

const catalog = parseCatalog(small);
const sorted = sortMaterials(catalog.materials, catalog.groups);
const ids = (list: readonly { id: string }[]) => list.map((m) => m.id);

describe('applyQuery', () => {
  it('US-002/AK-8: an empty query returns all materials in the given order', () => {
    expect(ids(applyQuery(sorted, {}))).toEqual(ids(sorted));
    expect(ids(applyQuery(sorted, { term: '   ', group: '', element: '' }))).toEqual(ids(sorted));
  });

  it('US-002/AK-1: filters by term and keeps the order', () => {
    const term = 'cr';
    expect(ids(applyQuery(sorted, { term }))).toEqual(
      ids(sorted.filter((m) => matchesTerm(m, term))),
    );
  });

  it('US-002/AK-3: filters by group', () => {
    for (const g of catalog.groups) {
      const r = applyQuery(sorted, { group: g.id });
      expect(r.length).toBe(sorted.filter((m) => m.group === g.id).length);
      expect(r.every((m) => m.group === g.id)).toBe(true);
    }
  });

  it('US-002/AK-4: filters by element listed in the composition table', () => {
    for (const element of availableElements(catalog)) {
      const expected = sorted.filter((m) => m.composition.some((c) => c.element === element));
      expect(ids(applyQuery(sorted, { element }))).toEqual(ids(expected));
    }
    expect(applyQuery(sorted, { element: 'Xx' })).toEqual([]);
  });

  it('US-002/AK-5: combines term, group and element with AND', () => {
    const element = 'Ni';
    const group = 'stainless-steel';
    const term = '14';
    const r = applyQuery(sorted, { term, group, element });
    expect(ids(r)).toEqual(
      ids(
        sorted.filter(
          (m) =>
            matchesTerm(m, term) &&
            m.group === group &&
            m.composition.some((c) => c.element === element),
        ),
      ),
    );
    expect(r.length).toBeLessThanOrEqual(applyQuery(sorted, { group }).length);
  });

  it('US-002/AK-9: removing a condition widens the result again', () => {
    const narrow = applyQuery(sorted, { term: '14', group: 'stainless-steel' });
    const wider = applyQuery(sorted, { group: 'stainless-steel' });
    const widest = applyQuery(sorted, {});
    expect(narrow.length).toBeLessThanOrEqual(wider.length);
    expect(wider.length).toBeLessThan(widest.length);
    expect(ids(applyQuery(sorted, { term: '', group: 'stainless-steel' }))).toEqual(ids(wider));
  });

  it('US-002/AK-6: returns an empty list when nothing matches and does not mutate the input', () => {
    const before = ids(sorted);
    expect(applyQuery(sorted, { term: 'no-such-material' })).toEqual([]);
    expect(ids(sorted)).toEqual(before);
  });
});

describe('availableGroups / availableElements', () => {
  it('US-002/AK-11: groups are those used by materials, in catalog order', () => {
    const used = new Set(catalog.materials.map((m) => m.group));
    const expected = [...catalog.groups]
      .sort((a, b) => a.order - b.order)
      .map((g) => g.id)
      .filter((g) => used.has(g));
    expect(availableGroups(catalog)).toEqual(expected);
  });

  it('US-002/AK-11: a group without materials is not offered', () => {
    const extended = {
      ...catalog,
      groups: [...catalog.groups, { id: 'unused-group', order: 99 }],
    };
    expect(availableGroups(extended)).not.toContain('unused-group');
  });

  it('US-002/AK-11: elements are exactly those occurring in compositions, unique and sorted', () => {
    const used = new Set(catalog.materials.flatMap((m) => m.composition.map((c) => c.element)));
    const result = availableElements(catalog);
    expect(new Set(result)).toEqual(used);
    expect(result).toHaveLength(used.size);
    expect(result).toEqual([...result].sort());
  });
});

/** Find term/group/element/system from the fixture so that the system really narrows a non-empty result. */
function findRestrictingCombo(
  sortedList: typeof sorted,
  systems: readonly string[],
): { term: string; group: string; element: string; system: string } {
  const terms = [...new Set(catalog.materials.flatMap((m) => [...m.number]))];
  for (const group of availableGroups(catalog))
    for (const element of availableElements(catalog))
      for (const system of systems)
        for (const term of terms) {
          const base = applyQuery(sortedList, { term, group, element });
          const withSystem = applyQuery(sortedList, { term, group, element, system });
          if (withSystem.length > 0 && withSystem.length < base.length)
            return { term, group, element, system };
        }
  throw new Error('fixture offers no combination in which the system narrows a non-empty result');
}

describe('system filter (US-010)', () => {
  const hasSystem = (m: (typeof sorted)[number], system: string) =>
    (m.designations ?? []).some((d) => d.system === system);
  const systems = availableSystems(catalog);

  it('US-010/AK-1: keeps only materials with a designation in exactly this system', () => {
    expect(systems.length).toBeGreaterThan(0);
    for (const system of systems) {
      expect(ids(applyQuery(sorted, { system }))).toEqual(
        ids(sorted.filter((m) => hasSystem(m, system))),
      );
    }
    expect(applyQuery(sorted, { system: 'XYZ' })).toEqual([]);
    expect(ids(applyQuery(sorted, { system: '' }))).toEqual(ids(sorted));
  });

  it('US-010/AK-2: systems are those occurring in designations, unique and sorted alphabetically', () => {
    const used = new Set(
      catalog.materials.flatMap((m) => (m.designations ?? []).map((d) => d.system)),
    );
    expect(new Set(systems)).toEqual(used);
    expect(systems).toHaveLength(used.size);
    expect(systems).toEqual([...systems].sort());
  });

  it('US-010/AK-3: combines term, group, element and system with AND', () => {
    const { term, group, element, system } = findRestrictingCombo(sorted, systems);
    const r = applyQuery(sorted, { term, group, element, system });
    expect(r.length).toBeGreaterThan(0);
    expect(ids(r)).toEqual(
      ids(
        sorted.filter(
          (m) =>
            matchesTerm(m, term) &&
            m.group === group &&
            m.composition.some((c) => c.element === element) &&
            hasSystem(m, system),
        ),
      ),
    );
    // the system restricts: a proper subset of the result without it
    expect(r.length).toBeLessThan(applyQuery(sorted, { term, group, element }).length);
  });

  it('US-010/AK-8: a catalog without any designation offers no system', () => {
    const bare = {
      ...catalog,
      materials: catalog.materials.map((m) => ({ ...m, designations: [] })),
    };
    expect(availableSystems(bare)).toEqual([]);
    expect(applyQuery(bare.materials, { system: 'AISI' })).toEqual([]);
  });
});
