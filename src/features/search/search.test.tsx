import { act, cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { CatalogProvider } from '../../app/catalog';
import { parseCatalog } from '../../catalog';
import {
  applyQuery,
  availableElements,
  availableGroups,
  availableSystems,
} from '../../domain/filter';
import { sortMaterials } from '../../domain/sort';
import { defaultRegistry } from '../../i18n/defaultRegistry';
import de from '../../i18n/locales/de/search.json';
import deCatalog from '../../i18n/locales/de/catalog.json';
import frCatalog from '../../i18n/locales/fr/catalog.json';
import fr from '../../i18n/locales/fr/search.json';
import small from '../../test/fixtures/small.catalog.json';
import { InMemoryCatalogRepository } from '../../test/inMemoryCatalogRepository';
import { renderWithProviders } from '../../test/render';
import { OverviewPage } from '../overview/OverviewPage';

const catalog = parseCatalog(small);
const sorted = sortMaterials(catalog.materials, catalog.groups);
const nameOf = (map: Record<string, unknown>, key: string) => (map as Record<string, string>)[key]!;

function setup(registry = defaultRegistry, data = catalog) {
  function Catalog({ children }: { children: ReactNode }) {
    return (
      <CatalogProvider repository={new InMemoryCatalogRepository(data)}>{children}</CatalogProvider>
    );
  }
  return renderWithProviders(<OverviewPage />, { catalogProvider: Catalog, registry });
}

const searchBox = () => screen.findByRole('searchbox', { name: de.term.label });
const countText = (n: number) => de.count_other.replace('{n}', String(n));

beforeEach(() => {
  act(() => {
    window.location.hash = '';
  });
  document.documentElement.lang = 'de';
});

describe('search and filter in the overview', () => {
  it('US-002/AK-10: controls have visible labels and update the list without navigation', async () => {
    setup();
    const input = await searchBox();
    expect(input).toHaveAttribute('type', 'search');
    expect(input).toHaveAttribute('enterkeyhint', 'search');
    expect(screen.getByRole('combobox', { name: de.group.label })).toBeVisible();
    expect(screen.getByRole('combobox', { name: de.element.label })).toBeVisible();
    expect(screen.getByText(de.term.label)).toBeVisible();

    const target = sorted[0]!;
    await userEvent.type(input, target.number);
    expect(screen.getAllByRole('link')).toHaveLength(
      applyQuery(sorted, { term: target.number }).length,
    );
    // The query lives in the address and replaces the history entry (ADR-0004).
    expect(window.location.hash).toContain('q=');
  });

  it('US-002/AK-2: a differently written term finds the same entries', async () => {
    setup();
    const input = await searchBox();
    await userEvent.type(input, 'x5crni1810');
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveTextContent('1.4301');
  });

  it('US-002/AK-8: a term with only spaces does not restrict the list', async () => {
    setup();
    await userEvent.type(await searchBox(), '   ');
    expect(screen.getAllByRole('link')).toHaveLength(sorted.length);
  });

  it('US-002/AK-3: the group filter restricts the list', async () => {
    setup();
    const groups = availableGroups(catalog);
    const group = groups[1]!;
    await userEvent.selectOptions(
      await screen.findByRole('combobox', { name: de.group.label }),
      group,
    );
    expect(screen.getAllByRole('link')).toHaveLength(applyQuery(sorted, { group }).length);
  });

  it('US-002/AK-4, AK-5: the element filter combines with the group filter (AND)', async () => {
    setup();
    const element = 'Ni';
    const group = 'stainless-steel';
    await userEvent.selectOptions(
      await screen.findByRole('combobox', { name: de.element.label }),
      element,
    );
    expect(screen.getAllByRole('link')).toHaveLength(applyQuery(sorted, { element }).length);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: de.group.label }), group);
    expect(screen.getAllByRole('link')).toHaveLength(applyQuery(sorted, { element, group }).length);
  });

  it('US-002/AK-9: clearing the field and the filters one by one widens the list again', async () => {
    setup();
    const input = await searchBox();
    const groupSelect = screen.getByRole('combobox', { name: de.group.label });
    await userEvent.type(input, '1');
    await userEvent.selectOptions(groupSelect, 'steel');
    const narrow = screen.getAllByRole('link').length;
    await userEvent.selectOptions(groupSelect, '');
    const wider = screen.getAllByRole('link').length;
    expect(wider).toBe(applyQuery(sorted, { term: '1' }).length);
    expect(wider).toBeGreaterThanOrEqual(narrow);
    await userEvent.click(screen.getByRole('button', { name: de.term.clear }));
    expect(screen.getAllByRole('link')).toHaveLength(sorted.length);
    expect(input).toHaveValue('');
    expect(window.location.hash).toBe('#/');
  });

  it('US-002/AK-6: no match shows "Keine Treffer" and one button resets everything', async () => {
    setup();
    await userEvent.type(await searchBox(), 'no-such-material');
    expect(screen.getByText(de.none.title)).toBeVisible();
    expect(screen.queryByRole('list')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: de.none.reset }));
    expect(screen.getAllByRole('link')).toHaveLength(sorted.length);
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(screen.getByRole('combobox', { name: de.group.label })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: de.element.label })).toHaveValue('');
  });

  it('US-002/AK-7: a polite live region announces the hit count, also for 0', async () => {
    setup();
    const input = await searchBox();
    const live = await screen.findByText(countText(sorted.length));
    expect(live).toHaveAttribute('aria-live', 'polite');
    await userEvent.type(input, 'x5crni1810');
    expect(live).toHaveTextContent(countText(1));
    await userEvent.clear(input);
    await userEvent.type(input, 'no-such-material');
    expect(live).toHaveTextContent(countText(0));
  });

  it('US-002/AK-7: the count uses the singular form for one hit', async () => {
    setup();
    await userEvent.type(await searchBox(), 'x5crni1810');
    expect(screen.getByText(de.count_one.replace('{n}', '1'))).toHaveAttribute(
      'aria-live',
      'polite',
    );
  });

  it('US-002/AK-10: the clear button is a button of at least 44 px (min-h/min-w token) and only shown with text', async () => {
    setup();
    const input = await searchBox();
    expect(screen.queryByRole('button', { name: de.term.clear })).toBeNull();
    await userEvent.type(input, 'a');
    const clear = screen.getByRole('button', { name: de.term.clear });
    expect(clear.className).toContain('min-h-tap');
    expect(clear.className).toContain('min-w-tap');
    await userEvent.click(clear);
    expect(input).toHaveFocus();
  });

  it('US-002/AK-11: filters offer "Alle" plus only groups and elements of the catalog, in German', async () => {
    setup();
    const groupSelect = await screen.findByRole('combobox', { name: de.group.label });
    const groupLabels = within(groupSelect)
      .getAllByRole('option')
      .map((o) => o.textContent);
    expect(groupLabels).toEqual([
      de.all,
      ...availableGroups(catalog).map((g) => nameOf(deCatalog.group, g)),
    ]);
    const elementSelect = screen.getByRole('combobox', { name: de.element.label });
    const elementLabels = within(elementSelect)
      .getAllByRole('option')
      .map((o) => o.textContent);
    expect(elementLabels).toEqual([
      de.all,
      ...availableElements(catalog).map((e) => `${e} – ${nameOf(deCatalog.element, e)}`),
    ]);
    expect(elementLabels).toContain('Cr – Chrom');
  });

  it('US-002/AK-11: in French the filters and the count are shown in French', async () => {
    // Force French through the preference the provider reads.
    window.localStorage.setItem('language', 'fr');
    try {
      setup();
      const groupSelect = await screen.findByRole('combobox', { name: fr.group.label });
      const groupLabels = within(groupSelect)
        .getAllByRole('option')
        .map((o) => o.textContent);
      expect(groupLabels).toEqual([
        fr.all,
        ...availableGroups(catalog).map((g) => nameOf(frCatalog.group, g)),
      ]);
      const elementSelect = screen.getByRole('combobox', { name: fr.element.label });
      expect(
        within(elementSelect).getByRole('option', { name: 'Cr – Chrome' }),
      ).toBeInTheDocument();
      expect(screen.getByText(new RegExp(`^${sorted.length} résultats$`))).toBeInTheDocument();
    } finally {
      window.localStorage.removeItem('language');
    }
  });

  it('US-002/AK-11: values from the address that the catalog does not offer are ignored', async () => {
    act(() => {
      window.location.hash = '#/?group=unknown&element=Xx';
    });
    setup();
    await searchBox();
    expect(screen.getAllByRole('link')).toHaveLength(sorted.length);
    expect(screen.getByRole('combobox', { name: de.group.label })).toHaveValue('');
  });

  it('US-002/AK-1: the state is read from the address (#/?q=…&group=…)', async () => {
    act(() => {
      window.location.hash = '#/?q=cr&group=stainless-steel';
    });
    setup();
    const input = await searchBox();
    expect(input).toHaveValue('cr');
    expect(screen.getAllByRole('link')).toHaveLength(
      applyQuery(sorted, { term: 'cr', group: 'stainless-steel' }).length,
    );
  });
});

describe('norm system filter in the overview (US-010)', () => {
  const systems = availableSystems(catalog);
  const systemSelect = () => screen.findByRole('combobox', { name: de.system.label });
  const countOf = (q: Parameters<typeof applyQuery>[1]) => applyQuery(sorted, q).length;

  // Derive term/group/element/system from the fixture so that the system really narrows a non-empty result.
  const findRestrictingCombo = () => {
    const terms = [...new Set(catalog.materials.flatMap((m) => [...m.number]))];
    for (const group of availableGroups(catalog))
      for (const element of availableElements(catalog))
        for (const system of systems)
          for (const term of terms) {
            const withSystem = countOf({ term, group, element, system });
            if (withSystem > 0 && withSystem < countOf({ term, group, element }))
              return { term, group, element, system };
          }
    throw new Error('fixture offers no restricting combination');
  };

  it('US-010/AK-1: choosing a system restricts the list to materials with that system', async () => {
    setup();
    const system = systems[0]!;
    await userEvent.selectOptions(await systemSelect(), system);
    expect(screen.getAllByRole('link')).toHaveLength(countOf({ system }));
    expect(window.location.hash).toContain(`system=${system}`);
  });

  it('US-010/AK-2: offers "Alle" plus the systems of the catalog, alphabetical and untranslated, also in French', async () => {
    window.localStorage.setItem('language', 'fr');
    try {
      setup();
      const select = await screen.findByRole('combobox', { name: fr.system.label });
      const labels = within(select)
        .getAllByRole('option')
        .map((o) => o.textContent);
      expect(labels).toEqual([fr.all, ...systems]);
      expect(systems).toEqual([...systems].sort());
    } finally {
      window.localStorage.removeItem('language');
    }
    const labelsDe = within(
      await (async () => {
        cleanup();
        setup();
        return systemSelect();
      })(),
    )
      .getAllByRole('option')
      .map((o) => o.textContent);
    expect(labelsDe).toEqual([de.all, ...systems]);
  });

  it('US-010/AK-3: the system combines with search, group and element (AND)', async () => {
    const q = findRestrictingCombo();
    const { system } = q;
    expect(countOf(q)).toBeGreaterThan(0);
    expect(countOf(q)).toBeLessThan(countOf({ term: q.term, group: q.group, element: q.element }));
    act(() => {
      window.location.hash = `#/?q=${q.term}&group=${q.group}&element=${q.element}&system=${system}`;
    });
    setup();
    await systemSelect();
    expect(screen.queryAllByRole('link')).toHaveLength(countOf(q));
    expect(await screen.findByText(countText(countOf(q)))).toBeVisible();
  });

  it('US-010/AK-4: the system is read from the address (#/?system=…)', async () => {
    const system = systems[0]!;
    act(() => {
      window.location.hash = `#/?system=${encodeURIComponent(system)}`;
    });
    setup();
    expect(await systemSelect()).toHaveValue(system);
    expect(screen.getAllByRole('link')).toHaveLength(countOf({ system }));
  });

  it('US-010/AK-5: a system that the catalog does not offer is ignored without a message', async () => {
    act(() => {
      window.location.hash = '#/?system=XYZ';
    });
    setup();
    expect(await systemSelect()).toHaveValue('');
    expect(screen.getAllByRole('link')).toHaveLength(sorted.length);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText(de.none.title)).toBeNull();
  });

  it('US-010/AK-6: no match offers a reset that also clears the system; undoing the filter widens the list', async () => {
    setup();
    const system = systems[0]!;
    const select = await systemSelect();
    await userEvent.selectOptions(select, system);
    const narrow = screen.getAllByRole('link').length;
    await userEvent.type(await searchBox(), 'no-such-material');
    expect(screen.getByText(de.none.title)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: de.none.reset }));
    expect(screen.getAllByRole('link')).toHaveLength(sorted.length);
    expect(select).toHaveValue('');
    expect(window.location.hash).toBe('#/');
    await userEvent.selectOptions(select, system);
    await userEvent.selectOptions(select, '');
    expect(screen.getAllByRole('link').length).toBeGreaterThanOrEqual(narrow);
    expect(screen.getAllByRole('link')).toHaveLength(sorted.length);
  });

  it('US-010/AK-7: the live region announces the hit count after choosing a system', async () => {
    setup();
    const live = await screen.findByText(countText(sorted.length));
    const system = systems[0]!;
    await userEvent.selectOptions(await systemSelect(), system);
    expect(live).toHaveAttribute('aria-live', 'polite');
    expect(live).toHaveTextContent(countText(countOf({ system })));
  });

  it('US-010/AK-8: a catalog without any designation does not offer the filter', async () => {
    const bare = parseCatalog({
      ...small,
      materials: small.materials.map((m) => ({ ...m, designations: [] })),
    });
    setup(defaultRegistry, bare);
    await searchBox();
    expect(screen.queryByRole('combobox', { name: de.system.label })).toBeNull();
    expect(screen.getByRole('combobox', { name: de.group.label })).toBeVisible();
  });

  it('US-010/AK-9: visible label, tap-size select, label in German and French', async () => {
    setup();
    const select = await systemSelect();
    expect(screen.getByText(de.system.label)).toBeVisible();
    expect(select.className).toContain('min-h-tap');
    expect(de.system.label).not.toBe('');
    expect(fr.system.label).not.toBe('');
    expect(fr.system.label).not.toBe(de.system.label);
  });
});
