import { createContext } from 'react';
import type { CatalogText, CatalogTextKind } from './catalogText';
import type { LanguageMeta } from './registry';
import type { Translate } from './translate';

export interface I18nValue {
  lang: string;
  languages: LanguageMeta[];
  setLanguage(code: string): void;
  t: Translate;
  catalogText(kind: CatalogTextKind, id: string): CatalogText;
}

export const I18nContext = createContext<I18nValue | null>(null);
