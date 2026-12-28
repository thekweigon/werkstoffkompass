import { describe, expect, it } from 'vitest';
import { parseCatalog } from '../catalog';
import small from '../test/fixtures/small.catalog.json';
import { compareMaterialNumbers, sortMaterials } from './sort';

const catalog = parseCatalog(small);

describe('compareMaterialNumbers', () => {
  it('US-001/AK-4: compares digit runs numerically, not lexically', () => {
    expect(compareMaterialNumbers('1.4016', '1.4301')).toBeLessThan(0);
    expect(compareMaterialNumbers('1.4301', '1.4016')).toBeGreaterThan(0);
    expect(compareMaterialNumbers('EN AW-2024', 'EN AW-5083')).toBeLessThan(0);
    expect(compareMaterialNumbers('A9', 'A10')).toBeLessThan(0);
    expect(compareMaterialNumbers('1.4301', '1.4301')).toBe(0);
  });

  it('US-001/AK-4: ignores leading zeros and treats a prefix as smaller', () => {
    expect(compareMaterialNumbers('A007', 'A8')).toBeLessThan(0);
    expect(compareMaterialNumbers('1.43', '1.4301')).toBeLessThan(0);
  });
});

describe('sortMaterials', () => {
  it('US-001/AK-4: orders by group order, then by material number', () => {
    const sorted = sortMaterials(catalog.materials, catalog.groups);
    const groupOrder = new Map(catalog.groups.map((g) => [g.id, g.order]));

    expect(sorted).toHaveLength(catalog.materials.length);
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1]!;
      const cur = sorted[i]!;
      const gp = groupOrder.get(prev.group)!;
      const gc = groupOrder.get(cur.group)!;
      expect(gp).toBeLessThanOrEqual(gc);
      if (gp === gc) {
        expect(compareMaterialNumbers(prev.number, cur.number)).toBeLessThanOrEqual(0);
      }
    }
  });

  it('US-001/AK-4: group order follows groups[].order even if the array is shuffled', () => {
    const reversed = [...catalog.groups].reverse();
    const sorted = sortMaterials(catalog.materials, reversed);
    const firstGroup = [...catalog.groups].sort((a, b) => a.order - b.order)[0]!.id;
    expect(sorted[0]!.group).toBe(firstGroup);
  });

  it('US-001/AK-1: keeps every material exactly once and does not mutate the input', () => {
    const before = catalog.materials.map((m) => m.id);
    const sorted = sortMaterials(catalog.materials, catalog.groups);
    expect(catalog.materials.map((m) => m.id)).toEqual(before);
    expect(new Set(sorted.map((m) => m.id))).toEqual(new Set(before));
  });

  it('US-001/AK-4: places materials of unknown groups last', () => {
    const [first, second] = catalog.materials as [
      (typeof catalog.materials)[number],
      (typeof catalog.materials)[number],
    ];
    const orphan = { ...first, id: 'orphan', number: '0.0000', group: 'unknown-group' };
    const sorted = sortMaterials([orphan, second], catalog.groups);
    expect(sorted.at(-1)!.id).toBe('orphan');
  });
});
