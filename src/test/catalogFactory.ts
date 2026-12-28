import type { Catalog, Material } from '../domain/catalog';

// Deterministic generator for larger catalogs (performance tests); mulberry32 PRNG with a fixed seed.
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ELEMENTS = ['Fe', 'C', 'Si', 'Mn', 'Cr', 'Ni', 'Mo', 'Al', 'Mg', 'Cu', 'Ti', 'Zn'];
const GROUPS = ['steel', 'stainless-steel', 'aluminium'];

export function createCatalog(count: number, seed = 1): Catalog {
  const rnd = prng(seed);
  const materials: Material[] = [];
  for (let i = 0; i < count; i++) {
    const group = GROUPS[Math.floor(rnd() * GROUPS.length)]!;
    const number = `1.${String(4000 + i).padStart(4, '0')}`;
    const composition = ELEMENTS.filter(() => rnd() < 0.4).map((element) => ({
      element,
      max: Math.round(rnd() * 1000) / 100,
    }));
    materials.push({
      id: number,
      number,
      name: `X${Math.floor(rnd() * 90) + 5}CrNi${Math.floor(rnd() * 20)}-${Math.floor(rnd() * 20)}`,
      group,
      standard: 'EN 10088-2',
      designations: [{ system: 'AISI', value: String(300 + Math.floor(rnd() * 100)) }],
      composition: composition.length > 0 ? composition : [{ element: 'Fe', balance: true }],
      sourceId: 'factory',
    });
  }
  return {
    schemaVersion: '1.0.0',
    catalogVersion: 'factory',
    groups: GROUPS.map((id, i) => ({ id, order: i + 1 })),
    sources: [],
    materials,
  };
}
