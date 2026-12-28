import type { Material } from './catalog';

/** Comparison form of a text: lower case without whitespace, dots and hyphens (US-002/AK-2). */
export function normalizeTerm(s: string): string {
  return s.toLowerCase().replace(/[\s.-]+/g, '');
}

const MATERIAL_NUMBER_SPELLING = /^\d[\d. ]*$/;

/** Material-number spelling (US-002/AK-12): after trimming a digit first, only digits, dots and spaces, at least one dot. */
export function isMaterialNumberSpelling(term: string): boolean {
  const t = term.trim();
  return MATERIAL_NUMBER_SPELLING.test(t) && t.includes('.');
}

/**
 * Builds the matcher for a term; the spelling is detected once per term, not per material.
 * - Material-number spelling (AK-12): only the normalized number is searched, as a prefix.
 * - Otherwise (AK-13, AK-14): the normalized term is a substring of number, name or a designation
 *   (value, or "system value"). An empty normalized term matches everything (AK-8).
 */
export function createTermMatcher(term: string): (m: Material) => boolean {
  const needle = normalizeTerm(term);
  if (needle === '') return () => true;
  if (isMaterialNumberSpelling(term)) {
    return (m) => normalizeTerm(m.number).startsWith(needle);
  }
  return (m) => {
    const candidates = [m.number, m.name];
    for (const d of m.designations ?? []) {
      candidates.push(d.value, `${d.system} ${d.value}`);
    }
    return candidates.some((c) => normalizeTerm(c).includes(needle));
  };
}

/** Convenience wrapper around {@link createTermMatcher} for a single material. */
export function matchesTerm(m: Material, term: string): boolean {
  return createTermMatcher(term)(m);
}
