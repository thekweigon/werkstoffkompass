import { describe, expect, it } from 'vitest';
import { parseCatalog } from '../catalog';
import small from '../test/fixtures/small.catalog.json';
import { classifyContent, findMaterial } from './composition';

const catalog = parseCatalog(small);
const kinds = () =>
  catalog.materials.flatMap((m) => m.composition.map((e) => classifyContent(e).kind));

describe('classifyContent', () => {
  it('US-003/AK-2: distinguishes all five content forms', () => {
    expect(classifyContent({ element: 'C', min: 0.07, max: 0.12 })).toEqual({
      kind: 'range',
      min: 0.07,
      max: 0.12,
    });
    expect(classifyContent({ element: 'C', max: 0.07 })).toEqual({ kind: 'max', max: 0.07 });
    expect(classifyContent({ element: 'Cr', min: 10.5 })).toEqual({ kind: 'min', min: 10.5 });
    expect(classifyContent({ element: 'Mn', value: 0.7 })).toEqual({ kind: 'fixed', value: 0.7 });
    expect(classifyContent({ element: 'Fe', balance: true })).toEqual({ kind: 'balance' });
  });

  it('US-003/AK-2: every entry of the fixture catalog is classified, all five forms occur', () => {
    expect([...new Set(kinds())].sort()).toEqual(['balance', 'fixed', 'max', 'min', 'range']);
    const total = catalog.materials.reduce((n, m) => n + m.composition.length, 0);
    expect(kinds()).toHaveLength(total);
  });
});

describe('findMaterial', () => {
  it('US-003/AK-5: finds a material by id; unknown id gives undefined (AK-8)', () => {
    const first = catalog.materials[0]!;
    expect(findMaterial(catalog, first.id)).toBe(first);
    expect(findMaterial(catalog, 'does-not-exist')).toBeUndefined();
  });
});
