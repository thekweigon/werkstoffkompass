import type { LanguageRegistry } from './registry';

/** Primary subtag of a language tag: "fr-CH" -> "fr". */
function primary(tag: string): string {
  return tag.trim().toLowerCase().split(/[-_]/)[0] ?? '';
}

/**
 * Start language (US-004/AK-1, AK-9): a stored value known to the registry wins; otherwise the (first) device
 * language decides by its primary subtag (any "fr*" -> fr); everything else gets the source language.
 */
export function resolveInitialLanguage(
  stored: string | null,
  device: readonly string[],
  registry: LanguageRegistry,
): string {
  if (stored !== null && registry.has(stored)) return stored;
  const first = device[0];
  if (first) {
    const code = primary(first);
    if (registry.has(code)) return code;
  }
  return registry.sourceLanguage;
}
