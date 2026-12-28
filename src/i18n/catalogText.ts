import { useI18n } from './useI18n';
import type { LanguageRegistry } from './registry';

export type CatalogTextKind = 'group' | 'element';

export interface CatalogText {
  text: string;
  /** Set only if the text is in a language other than the app language (for the `lang` attribute). */
  lang?: string;
}

/**
 * Catalog texts (group names, element names) with a uniform fallback (ADR-0003, US-016):
 * chosen language, then source language, then the identifier (group id / element symbol). Never a key.
 * An empty string counts as missing and falls back.
 */
export function catalogText(
  registry: LanguageRegistry,
  lang: string,
  kind: CatalogTextKind,
  id: string,
): CatalogText {
  const key = `${kind}.${id}`;
  const own = registry.messages[lang]?.['catalog']?.[key];
  if (own !== undefined && own !== '') return { text: own };
  const source = registry.sourceLanguage;
  const fallback = registry.messages[source]?.['catalog']?.[key];
  if (fallback !== undefined && fallback !== '')
    return source === lang ? { text: fallback } : { text: fallback, lang: source };
  return { text: id };
}

export function useCatalogText(): (kind: CatalogTextKind, id: string) => CatalogText {
  return useI18n().catalogText;
}
