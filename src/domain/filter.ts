import type { Catalog, ElementSymbol, GroupId, Material } from './catalog';
import { createTermMatcher } from './search';

export interface MaterialQuery {
  term?: string;
  group?: GroupId;
  element?: ElementSymbol;
  /** Norm system, e.g. "AISI": at least one designation with exactly this system (US-010/AK-1). */
  system?: string;
}

/** Materials meeting all set conditions (AND, US-002/AK-5); the input order is preserved. */
export function applyQuery(materials: readonly Material[], q: MaterialQuery): Material[] {
  const { term, group, element, system } = q;
  const matchesTerm = term === undefined ? undefined : createTermMatcher(term);
  return materials.filter(
    (m) =>
      (matchesTerm === undefined || matchesTerm(m)) &&
      (!group || m.group === group) &&
      (!element || m.composition.some((c) => c.element === element)) &&
      (!system || (m.designations ?? []).some((d) => d.system === system)),
  );
}

/** Groups that occur in at least one material, in catalog order (US-002/AK-11). */
export function availableGroups(c: Catalog): GroupId[] {
  const used = new Set(c.materials.map((m) => m.group));
  return [...c.groups]
    .sort((a, b) => a.order - b.order)
    .map((g) => g.id)
    .filter((id) => used.has(id));
}

/** Elements that occur in at least one composition, sorted by symbol (US-002/AK-11). */
export function availableElements(c: Catalog): ElementSymbol[] {
  const used = new Set<ElementSymbol>();
  for (const m of c.materials) for (const e of m.composition) used.add(e.element);
  return [...used].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/** Norm systems occurring in at least one designation, sorted alphabetically; [] if none (US-010/AK-2, AK-8). */
export function availableSystems(c: Catalog): string[] {
  const used = new Set<string>();
  for (const m of c.materials) for (const d of m.designations ?? []) used.add(d.system);
  return [...used].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}
