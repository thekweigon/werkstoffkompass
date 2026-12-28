import { describe, expect, it } from 'vitest';
import type { Material } from './catalog';
import { designationsBySystem, materialsWithSameDesignation } from './designations';

function mat(id: string, designations?: [string, string][]): Material {
  return {
    id,
    number: id,
    name: `Name ${id}`,
    group: 'steel',
    standard: 'EN',
    composition: [{ element: 'Fe', balance: true }],
    sourceId: 's',
    ...(designations
      ? { designations: designations.map(([system, value]) => ({ system, value })) }
      : {}),
  };
}

// Overview order is the array order (sorted input), deliberately different from the id order.
const subject = mat('subject', [
  ['UNS', 'S30400'],
  ['AISI', '304'],
  ['AISI', '304H'],
]);
const sorted: Material[] = [
  mat('c-variant', [['UNS', 'S 30400']]),
  subject,
  mat('a-upper', [['AISI', ' 304 ']]),
  mat('b-low', [['AISI', '304L']]),
  mat('d-other-system', [['AA', '304']]),
  mat('e-none'),
  mat('f-dotted', [['UNS', 's-304.00']]),
];

describe('designationsBySystem', () => {
  it('US-009/AK-1: groups values by system', () => {
    expect(designationsBySystem(subject)).toEqual([
      { system: 'UNS', values: ['S30400'] },
      { system: 'AISI', values: ['304', '304H'] },
    ]);
  });

  it('US-009/AK-7: systems and values keep the catalog order of first occurrence', () => {
    const m = mat('x', [
      ['AISI', '2'],
      ['UNS', 'U'],
      ['AISI', '1'],
    ]);
    expect(designationsBySystem(m).map((g) => g.system)).toEqual(['AISI', 'UNS']);
    expect(designationsBySystem(m)[0]!.values).toEqual(['2', '1']);
  });

  it('US-009/AK-3: a material without designations has no groups', () => {
    expect(designationsBySystem(mat('n'))).toEqual([]);
    expect(designationsBySystem(mat('n', []))).toEqual([]);
  });
});

describe('materialsWithSameDesignation', () => {
  it('US-009/AK-4: lists other materials with the same system and designation, never the material itself', () => {
    const result = materialsWithSameDesignation(subject, sorted);
    for (const r of result) expect(r.materials.map((m) => m.id)).not.toContain(subject.id);
    const aisi = result.find((r) => r.system === 'AISI' && r.value === '304')!;
    expect(aisi.materials.map((m) => m.id)).toEqual(['a-upper']);
  });

  it('US-009/AK-6: compares normalized (case, spaces, dots, hyphens); 304 differs from 304L and 304H', () => {
    const result = materialsWithSameDesignation(subject, sorted);
    const uns = result.find((r) => r.system === 'UNS')!;
    expect(uns.materials.map((m) => m.id)).toEqual(['c-variant', 'f-dotted']);
    const all = result.flatMap((r) => r.materials.map((m) => m.id));
    expect(all).not.toContain('b-low');
  });

  it('US-009/AK-6: the system must match exactly (AA 304 is not AISI 304)', () => {
    const all = materialsWithSameDesignation(subject, sorted).flatMap((r) =>
      r.materials.map((m) => m.id),
    );
    expect(all).not.toContain('d-other-system');
  });

  it('US-009/AK-5: designations without other materials are omitted', () => {
    const result = materialsWithSameDesignation(subject, sorted);
    expect(result.some((r) => r.value === '304H')).toBe(false);
    expect(materialsWithSameDesignation(mat('lone', [['AISI', '999']]), sorted)).toEqual([]);
    expect(materialsWithSameDesignation(mat('none'), sorted)).toEqual([]);
  });

  it('US-009/AK-7: entries follow the designation order, materials the overview order', () => {
    const result = materialsWithSameDesignation(subject, sorted);
    expect(result.map((r) => r.system)).toEqual(['UNS', 'AISI']);
    const uns = result[0]!.materials.map((m) => sorted.indexOf(m));
    expect(uns).toEqual([...uns].sort((a, b) => a - b));
  });
});
