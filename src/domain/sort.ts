import type { Catalog, Material } from './catalog';

const CHUNK = /(\d+)|(\D+)/g;

function chunks(value: string): string[] {
  return value.match(CHUNK) ?? [];
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareDigitRuns(a: string, b: string): number {
  const x = a.replace(/^0+(?=\d)/, '');
  const y = b.replace(/^0+(?=\d)/, '');
  if (x.length !== y.length) return x.length < y.length ? -1 : 1;
  return compareText(x, y);
}

/** Natural order: digit runs compare numerically, other text by code unit (no Intl). */
export function compareMaterialNumbers(a: string, b: string): number {
  const ca = chunks(a);
  const cb = chunks(b);
  const n = Math.min(ca.length, cb.length);
  for (let i = 0; i < n; i++) {
    const x = ca[i] ?? '';
    const y = cb[i] ?? '';
    const numeric = /^\d/.test(x) && /^\d/.test(y);
    const r = numeric ? compareDigitRuns(x, y) : compareText(x, y);
    if (r !== 0) return r;
  }
  return ca.length - cb.length;
}

/** Sorted by group order, then material number; unknown groups last. Input is not mutated. */
export function sortMaterials(
  materials: readonly Material[],
  groups: Catalog['groups'],
): Material[] {
  const order = new Map(groups.map((g) => [g.id, g.order]));
  const rank = (m: Material) => order.get(m.group) ?? Number.POSITIVE_INFINITY;
  return [...materials].sort((a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra < rb ? -1 : 1;
    return (
      compareMaterialNumbers(a.number, b.number) ||
      compareText(a.group, b.group) ||
      compareText(a.id, b.id)
    );
  });
}
