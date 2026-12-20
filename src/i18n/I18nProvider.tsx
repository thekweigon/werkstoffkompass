import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { getDeviceLanguages, preferences } from '../platform';
import { catalogText } from './catalogText';
import { I18nContext, type I18nValue } from './I18nContext';
import { defaultRegistry } from './defaultRegistry';
import type { LanguageRegistry } from './registry';
import { resolveInitialLanguage } from './resolveInitialLanguage';
import { createTranslate } from './translate';

export const LANGUAGE_PREFERENCE_KEY = 'language';

export function I18nProvider({
  children,
  registry = defaultRegistry,
}: {
  children: ReactNode;
  registry?: LanguageRegistry;
}) {
  const [lang, setLang] = useState(() =>
    resolveInitialLanguage(
      preferences.get(LANGUAGE_PREFERENCE_KEY),
      getDeviceLanguages(),
      registry,
    ),
  );

  // US-004/AK-5: the html element always carries the app language.
  useLayoutEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLanguage = useCallback(
    (code: string) => {
      if (!registry.has(code)) return;
      setLang(code);
      preferences.set(LANGUAGE_PREFERENCE_KEY, code); // a failing store must not block the switch (US-004/AK-8)
    },
    [registry],
  );

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      languages: registry.languages,
      setLanguage,
      t: createTranslate(registry, lang, { strict: import.meta.env.MODE === 'test' }),
      catalogText: (kind, id) => catalogText(registry, lang, kind, id),
    }),
    [lang, registry, setLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
