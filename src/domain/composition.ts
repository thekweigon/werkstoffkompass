import type { Catalog, CompositionEntry, Material } from './catalog';

/** How the content of one alloying element is stated in the catalog (US-003/AK-2). */
export type ContentKind =
  | { kind: 'range'; min: number; max: number }
  | { kind: 'max'; max: number }
  | { kind: 'min'; min: number }
  | { kind: 'fixed'; value: number }
  | { kind: 'balance' };

export function classifyContent(e: CompositionEntry): ContentKind {
  if ('balance' in e) return { kind: 'balance' };
  if ('value' in e) return { kind: 'fixed', value: e.value };
  if (e.min !== undefined && e.max !== undefined) return { kind: 'range', min: e.min, max: e.max };
  if (e.max !== undefined) return { kind: 'max', max: e.max };
  if (e.min !== undefined) return { kind: 'min', min: e.min };
  // Excluded by the catalog schema (at least one of min/max); treated as unspecified base content.
  return { kind: 'balance' };
}

export function findMaterial(c: Catalog, id: string): Material | undefined {
  return c.materials.find((m) => m.id === id);
}
