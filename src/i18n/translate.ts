import { formatNumber } from './format';
import type { LanguageRegistry, Messages } from './registry';

export type TranslateParams = Record<string, string | number>;
export type Translate = (key: string, params?: TranslateParams) => string;

export interface TranslateOptions {
  /** Throw on a missing key instead of falling back (used in tests). */
  strict?: boolean;
}

function lookup(
  registry: LanguageRegistry,
  lang: string,
  namespace: string,
  key: string,
  count?: number,
): string | undefined {
  const messages: Messages | undefined = registry.messages[lang]?.[namespace];
  if (!messages) return undefined;
  if (count !== undefined) {
    const category = new Intl.PluralRules(lang).select(count);
    const plural = messages[`${key}_${category}`] ?? messages[`${key}_other`];
    if (plural !== undefined) return plural;
  }
  return messages[key];
}

function interpolate(text: string, params: TranslateParams | undefined, lang: string): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = params[name];
    if (value === undefined) return whole;
    return typeof value === 'number' ? formatNumber(value, lang) : value;
  });
}

/**
 * Creates `t` for one language. Keys look like `namespace:key.path`; plurals use the suffixes `_one`/`_other`
 * (CLDR categories) selected by the numeric `count` parameter. Missing text falls back to the source language.
 */
export function createTranslate(
  registry: LanguageRegistry,
  lang: string,
  options: TranslateOptions = {},
): Translate {
  return (key, params) => {
    const sep = key.indexOf(':');
    const namespace = sep > 0 ? key.slice(0, sep) : 'common';
    const path = sep > 0 ? key.slice(sep + 1) : key;
    const count = typeof params?.count === 'number' ? params.count : undefined;

    let text = lookup(registry, lang, namespace, path, count);
    if (text === undefined) {
      if (options.strict) throw new Error(`i18n: missing text "${key}" for language "${lang}"`);
      text = lookup(registry, registry.sourceLanguage, namespace, path, count);
    }
    if (text === undefined) return key;
    return interpolate(text, params, lang);
  };
}
