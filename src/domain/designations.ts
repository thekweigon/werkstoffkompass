import type { Material } from './catalog';
import { normalizeTerm } from './search';

/** Designations of one norm system, values in catalog order (US-009/AK-1). */
export interface SystemGroup {
  system: string;
  values: string[];
}

/** Other materials carrying the same designation (same system, same normalized value). */
export interface SameDesignation {
  system: string;
  value: string;
  materials: Material[];
}

/** Groups designations by system; systems and values keep the order of first occurrence (US-009/AK-1, AK-7). */
export function designationsBySystem(m: Material): SystemGroup[] {
  const groups: SystemGroup[] = [];
  for (const d of m.designations ?? []) {
    let group = groups.find((g) => g.system === d.system);
    if (!group) {
      group = { system: d.system, values: [] };
      groups.push(group);
    }
    group.values.push(d.value);
  }
  return groups;
}

/**
 * For each designation of `m`: the other materials with the same system (exact) and an equal normalized
 * value (US-009/AK-6; "304" differs from "304L"). `m` itself is excluded (AK-4), entries without other
 * materials are omitted (AK-5). Materials follow the order of `sorted` (AK-7); designations repeating the
 * same system and normalized value are reported once.
 */
export function materialsWithSameDesignation(
  m: Material,
  sorted: readonly Material[],
): SameDesignation[] {
  const result: SameDesignation[] = [];
  const seen = new Set<string>();
  for (const d of m.designations ?? []) {
    const wanted = normalizeTerm(d.value);
    const key = `${d.system}\u0000${wanted}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const materials = sorted.filter(
      (o) =>
        o.id !== m.id &&
        (o.designations ?? []).some(
          (od) => od.system === d.system && normalizeTerm(od.value) === wanted,
        ),
    );
    if (materials.length > 0) result.push({ system: d.system, value: d.value, materials });
  }
  return result;
}
