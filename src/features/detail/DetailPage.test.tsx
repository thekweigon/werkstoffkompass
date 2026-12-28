import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { CatalogProvider } from '../../app/catalog';
import { formatRoute } from '../../app/router';
import { CatalogLoadError, parseCatalog } from '../../catalog';
import { classifyContent } from '../../domain/composition';
import { formatContent } from '../../i18n/format';
import { createTranslate } from '../../i18n/translate';
import { defaultRegistry } from '../../i18n/defaultRegistry';
import deCatalog from '../../i18n/locales/de/catalog.json';
import deDetail from '../../i18n/locales/de/detail.json';
import deEquivalents from '../../i18n/locales/de/equivalents.json';
import deStatus from '../../i18n/locales/de/status.json';
import small from '../../test/fixtures/small.catalog.json';
import { InMemoryCatalogRepository } from '../../test/inMemoryCatalogRepository';
import { renderWithProviders } from '../../test/render';
import { DetailPage } from './DetailPage';

const catalog = parseCatalog(small);
const withDesignations = catalog.materials.find((m) => (m.designations ?? []).length > 0)!;
const withoutDesignations = catalog.materials.find((m) => !m.designations?.length)!;
const t = createTranslate(defaultRegistry, 'de', { strict: true });
const groups = deCatalog.group as Record<string, string>;
const elements = deCatalog.element as Record<string, string>;

function setup(id: string, repo = new InMemoryCatalogRepository(catalog)) {
  function Catalog({ children }: { children: ReactNode }) {
    return <CatalogProvider repository={repo}>{children}</CatalogProvider>;
  }
  return renderWithProviders(<DetailPage id={id} />, { catalogProvider: Catalog });
}

describe('DetailPage', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState(null, '', '/');
  });

  it('US-003/AK-1: shows number, short name, group, standard and designations', async () => {
    const m = withDesignations;
    setup(m.id);
    const h1 = await screen.findByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent(m.name);
    const dl = document.querySelector('dl')!;
    expect(dl).toHaveTextContent(m.number);
    expect(dl).toHaveTextContent(groups[m.group]!);
    expect(dl).toHaveTextContent(m.standard);
    // Designations moved to the "Equivalents" section (US-009/AK-1), no longer part of the metadata.
    expect(dl.querySelectorAll('dt')).toHaveLength(4);
    const section = screen
      .getByRole('heading', { level: 2, name: deEquivalents.heading })
      .closest('section')!;
    for (const d of m.designations ?? []) expect(section).toHaveTextContent(d.value);
  });

  it('US-003/AK-2: one table row per element with symbol, name and formatted content', async () => {
    for (const m of catalog.materials) {
      const { unmount } = setup(m.id);
      await screen.findByRole('table');
      const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
      expect(rows).toHaveLength(m.composition.length);
      m.composition.forEach((e, i) => {
        const row = rows[i]!;
        expect(within(row).getByRole('rowheader')).toHaveTextContent(e.element);
        const cells = within(row).getAllByRole('cell');
        expect(cells[0]).toHaveTextContent(elements[e.element]!);
        expect(cells[1]).toHaveTextContent(formatContent(classifyContent(e), 'de', t));
      });
      unmount();
    }
  });

  it('US-003/AK-3: the element rows follow the catalog order', async () => {
    for (const m of catalog.materials) {
      const { unmount } = setup(m.id);
      await screen.findByRole('table');
      const symbols = screen.getAllByRole('rowheader').map((c) => c.textContent);
      expect(symbols).toEqual(m.composition.map((e) => e.element));
      unmount();
    }
  });

  it('US-003/AK-5: a direct address shows the material (parseRoute path via App)', async () => {
    const m = catalog.materials[1]!;
    window.history.replaceState(null, '', formatRoute({ name: 'detail', id: m.id }));
    renderWithProviders(<App repository={new InMemoryCatalogRepository(catalog)} />);
    expect(await screen.findByRole('heading', { level: 1, name: m.name })).toBeInTheDocument();
  });

  it('US-003/AK-6: the table has a caption, column headers and row headers with scope', async () => {
    setup(catalog.materials[0]!.id);
    const table = await screen.findByRole('table');
    expect(table).toHaveAccessibleName(deDetail.composition.caption);
    const cols = within(table).getAllByRole('columnheader');
    expect(cols).toHaveLength(3);
    cols.forEach((c) => expect(c).toHaveAttribute('scope', 'col'));
    within(table)
      .getAllByRole('rowheader')
      .forEach((c) => expect(c).toHaveAttribute('scope', 'row'));
  });

  it('US-003/AK-7: shows the source as text (title, publisher, license) without link, plus the disclaimer', async () => {
    const m = withDesignations;
    setup(m.id);
    const source = catalog.sources.find((s) => s.id === m.sourceId)!;
    const note = (await screen.findByRole('heading', { name: deDetail.source.heading }))
      .parentElement!;
    expect(note).toHaveTextContent(source.title);
    expect(note).toHaveTextContent(source.publisher);
    expect(note).toHaveTextContent(source.license);
    expect(screen.getByText(deDetail.source.disclaimer)).toBeVisible();
    for (const link of screen.queryAllByRole('link')) {
      expect(link).not.toHaveAttribute('href', source.url);
    }
    expect(document.querySelector(`a[href="${source.url}"]`)).toBeNull();
  });

  it('US-003/AK-8: an unknown id shows the not-found notice with a way to the overview', async () => {
    setup('does-not-exist');
    expect(
      await screen.findByRole('heading', { level: 1, name: deDetail.notFound.title }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: deDetail.notFound.toOverview }));
    expect(window.location.hash).toBe(formatRoute({ name: 'overview', query: {} }));
  });

  it('US-020/AK-4: the detail address without a stored copy shows the sign-in notice with a link', async () => {
    const repo = new InMemoryCatalogRepository(new CatalogLoadError('auth'));
    setup(withDesignations.id, repo);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(deStatus.auth.title);
    expect(within(alert).getByRole('link', { name: deStatus.auth.action })).toBeVisible();
    expect(within(alert).queryByRole('button', { name: deStatus.error.retry })).toBeNull();
  });

  it('US-003/AK-9: a load error shows the same message with retry, and retry loads the material', async () => {
    const repo = new InMemoryCatalogRepository(new CatalogLoadError('network'), catalog);
    setup(withDesignations.id, repo);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(deStatus.error.title);
    expect(alert).toHaveTextContent(deStatus.error.network);
    await userEvent.click(within(alert).getByRole('button', { name: deStatus.error.retry }));
    expect(
      await screen.findByRole('heading', { level: 1, name: withDesignations.name }),
    ).toBeInTheDocument();
  });

  it('US-003/AK-10: the back button is visible, at least 44 px, and falls back to the overview', async () => {
    setup(withDesignations.id);
    await screen.findByRole('table');
    const back = screen.getByRole('button', { name: deDetail.back });
    expect(back).toBeVisible();
    expect(back.className).toContain('min-h-tap');
    expect(back.className).toContain('min-w-tap');
    await userEvent.click(back);
    // No in-app history entry (fresh start): goes to the overview.
    expect(window.location.hash).toBe(formatRoute({ name: 'overview', query: {} }));
  });

  it('US-003/AK-10: with an in-app predecessor the back button goes back in the history', async () => {
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    window.history.replaceState({ wkDepth: 1 }, '', '/');
    setup(withDesignations.id);
    await userEvent.click(await screen.findByRole('button', { name: deDetail.back }));
    expect(back).toHaveBeenCalledOnce();
    back.mockRestore();
  });

  it('US-003/AK-11: designations are hidden entirely if the entry has none', async () => {
    setup(withoutDesignations.id);
    await screen.findByRole('table');
    expect(screen.queryByText(deEquivalents.heading)).toBeNull();
    expect(screen.queryByText(deEquivalents.note)).toBeNull();
    expect(document.body).not.toHaveTextContent('undefined');
    expect(document.querySelectorAll('dt')).toHaveLength(4);
  });

  it('US-009/AK-1: the detail view contains the equivalents section after the general data', async () => {
    setup(withDesignations.id);
    const headings = (await screen.findAllByRole('heading', { level: 2 })).map(
      (h) => h.textContent,
    );
    expect(headings).toContain(deEquivalents.heading);
    expect(headings.indexOf(deDetail.meta.heading)).toBeLessThan(
      headings.indexOf(deEquivalents.heading),
    );
  });

  it('US-003/AK-1: moves focus to the heading once the material is shown', async () => {
    setup(withDesignations.id);
    const h1 = await screen.findByRole('heading', { level: 1 });
    await waitFor(() => expect(h1).toHaveFocus());
  });
});
