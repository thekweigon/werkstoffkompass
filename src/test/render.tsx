import { render, type RenderOptions, type RenderResult } from '@testing-library/react';
import type { ComponentType, ReactElement, ReactNode } from 'react';
import { I18nProvider } from '../i18n';
import type { LanguageRegistry } from '../i18n';

export interface ProviderOptions extends Omit<RenderOptions, 'wrapper'> {
  registry?: LanguageRegistry;
  /** Optional catalog provider (e.g. CatalogProvider with an in-memory repository, from T4 on). */
  catalogProvider?: ComponentType<{ children: ReactNode }>;
}

export function renderWithProviders(ui: ReactElement, options: ProviderOptions = {}): RenderResult {
  const { registry, catalogProvider: Catalog, ...rest } = options;
  function Wrapper({ children }: { children: ReactNode }) {
    const inner = Catalog ? <Catalog>{children}</Catalog> : children;
    return <I18nProvider registry={registry}>{inner}</I18nProvider>;
  }
  return render(ui, { wrapper: Wrapper, ...rest });
}
