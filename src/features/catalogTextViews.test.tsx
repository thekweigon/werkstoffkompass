import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CatalogProvider } from '../app/catalog';
import type { Catalog } from '../domain/catalog';
import { defaultRegistry } from '../i18n/defaultRegistry';
import type { LanguageRegistry } from '../i18n';
import { createCatalog } from '../test/catalogFactory';
import { InMemoryCatalogRepository } from '../test/inMemoryCatalogRepository';
import { renderWithProviders } from '../test/render';
import { DetailPage } from './detail/DetailPage';
import { OverviewPage } from './overview/OverviewPage';

// Catalog with an unknown group ("mystery", sorted last) and an unknown element ("Xx").
const base = createCatalog(3);
const catalog: Catalog = {
  ...base,
  groups: [...base.groups, { id: 'mystery', order: 99 }],
  materials: base.materials.map((m, i) =>
    i === 0
      ? {
          ...m,
          group: 'mystery',
          composition: [
            { element: 'Xx', max: 1 },
            { element: 'Cr', max: 2 },
          ],
        }
      : m,
  ),
};
const unknown = catalog.materials[0]!;

/** French lacks the texts for "steel" and "Cr" (German fallback); "mystery" and "Xx" exist nowhere. */
function registry(): LanguageRegistry {
  const fr = defaultRegistry.messages['fr']!;
  const frCatalog = { ...fr['catalog'] };
  delete frCatalog['group.steel'];
  delete frCatalog['element.Cr'];
  return {
    ...defaultRegistry,
    messages: { ...defaultRegistry.messages, fr: { ...fr, catalog: frCatalog } },
  };
}

function setup(ui: ReactNode, lang: 'de' | 'fr') {
  window.localStorage.setItem('language', lang);
  return renderWithProviders(<>{ui}</>, {
    registry: registry(),
    catalogProvider: ({ children }) => (
      <CatalogProvider repository={new InMemoryCatalogRepository(catalog)}>
        {children}
      </CatalogProvider>
    ),
  });
}

const noKeys = (el: HTMLElement) => {
  for (const bad of ['group.', 'element.', 'undefined']) expect(el.textContent).not.toContain(bad);
};

describe('catalog text fallback in all views (US-016)', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.location.hash = '';
    window.localStorage.clear();
  });

  it.each(['de', 'fr'] as const)(
    'US-016/AK-5: overview and filters show no keys (%s)',
    async (lang) => {
      const { container } = setup(<OverviewPage />, lang);
      await screen.findAllByRole('link');
      noKeys(container);
      const [group, element] = screen.getAllByRole('combobox');
      expect(within(group!).getByRole('option', { name: 'mystery' })).toBeInTheDocument();
      expect(within(element!).getByRole('option', { name: 'Xx – Xx' })).toBeInTheDocument();
    },
  );

  it.each(['de', 'fr'] as const)('US-016/AK-5: detail shows no keys (%s)', async (lang) => {
    const { container } = setup(<DetailPage id={unknown.id} />, lang);
    const table = await screen.findByRole('table');
    noKeys(container);
    expect(within(container.querySelector('dl')!).getByText('mystery')).toBeInTheDocument();
    expect(within(table).getAllByText('Xx').length).toBeGreaterThan(0);
  });

  it('US-016/AK-6: German fallback text in the French view is marked lang="de"', async () => {
    const { container } = setup(<DetailPage id={unknown.id} />, 'fr');
    const table = await screen.findByRole('table');
    const row = within(table).getByText('Cr', { selector: 'th' }).closest('tr')!;
    const fallback = row.querySelector('td span')!;
    expect(fallback).toHaveTextContent('Chrom');
    expect(fallback).toHaveAttribute('lang', 'de');
    // the id fallback is a proper name: no lang
    expect(container.querySelector('dl')!.querySelector('span[lang]')).toBeNull();
  });

  it('US-016/AK-6, AK-7: options carry lang="de" and stay sorted; selecting a fallback entry filters', async () => {
    setup(<OverviewPage />, 'fr');
    await screen.findAllByRole('link');
    const [group, element] = screen.getAllByRole('combobox');
    const groupValues = within(group!)
      .getAllByRole('option')
      .slice(1)
      .map((o) => (o as HTMLOptionElement).value);
    expect(groupValues).toEqual(
      catalog.groups
        .filter((g) => catalog.materials.some((m) => m.group === g.id))
        .map((g) => g.id),
    );
    expect(within(element!).getByRole('option', { name: 'Cr – Chrom' })).toHaveAttribute(
      'lang',
      'de',
    );
    const symbols = within(element!)
      .getAllByRole('option')
      .slice(1)
      .map((o) => (o as HTMLOptionElement).value);
    expect(symbols).toEqual([...symbols].sort((a, b) => a.localeCompare(b)));
    await userEvent.selectOptions(element!, 'Xx');
    expect(await screen.findAllByRole('link')).toHaveLength(1);
  });
});
