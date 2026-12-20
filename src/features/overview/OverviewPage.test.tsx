import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { CatalogProvider } from '../../app/catalog';
import { LOGIN_HREF, formatRoute } from '../../app/router';
import { CatalogLoadError, parseCatalog } from '../../catalog';
import { sortMaterials } from '../../domain/sort';
import empty from '../../test/fixtures/empty.catalog.json';
import small from '../../test/fixtures/small.catalog.json';
import { InMemoryCatalogRepository } from '../../test/inMemoryCatalogRepository';
import { renderWithProviders } from '../../test/render';
import de from '../../i18n/locales/de/catalog.json';
import deOffline from '../../i18n/locales/de/offline.json';
import deStatus from '../../i18n/locales/de/status.json';
import { formatDate } from '../../i18n/format';
import { OverviewPage } from './OverviewPage';

const catalog = parseCatalog(small);
const sorted = sortMaterials(catalog.materials, catalog.groups);
const groupNames = de.group as Record<string, string>;

function setup(repo: InMemoryCatalogRepository) {
  function Catalog({ children }: { children: ReactNode }) {
    return <CatalogProvider repository={repo}>{children}</CatalogProvider>;
  }
  return renderWithProviders(<OverviewPage />, { catalogProvider: Catalog });
}

describe('OverviewPage', () => {
  it('US-001/AK-1: lists every catalog material exactly once', async () => {
    setup(new InMemoryCatalogRepository(catalog));
    const items = await screen.findAllByRole('listitem');
    expect(items).toHaveLength(catalog.materials.length);
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(new Set(hrefs).size).toBe(catalog.materials.length);
    for (const m of catalog.materials) {
      expect(hrefs).toContain(formatRoute({ name: 'detail', id: m.id }));
    }
  });

  it('US-001/AK-2: an entry shows number, short name and group name', async () => {
    setup(new InMemoryCatalogRepository(catalog));
    const links = await screen.findAllByRole('link');
    sorted.forEach((m, i) => {
      const link = links[i]!;
      expect(link).toHaveTextContent(m.number);
      expect(link).toHaveTextContent(m.name);
      expect(link).toHaveTextContent(groupNames[m.group]!);
      // No further mandatory data such as the standard.
      expect(link).not.toHaveTextContent(m.standard);
    });
  });

  it('US-001/AK-3: each entry links to the detail view of its material', async () => {
    setup(new InMemoryCatalogRepository(catalog));
    const links = await screen.findAllByRole('link');
    sorted.forEach((m, i) => {
      expect(links[i]).toHaveAttribute('href', formatRoute({ name: 'detail', id: m.id }));
    });
  });

  it('US-001/AK-4: entries are ordered by group order, then by number', async () => {
    setup(new InMemoryCatalogRepository(catalog));
    const items = await screen.findAllByRole('listitem');
    const texts = items.map((li) => within(li).getByRole('link').textContent ?? '');
    sorted.forEach((m, i) => expect(texts[i]).toContain(m.number));
  });

  it('US-001/AK-6: every entry is one link with the full text as accessible name', async () => {
    setup(new InMemoryCatalogRepository(catalog));
    const links = await screen.findAllByRole('link');
    expect(links).toHaveLength(catalog.materials.length);
    sorted.forEach((m, i) => {
      const name = links[i]!.textContent ?? '';
      expect(name).toContain(m.number);
      expect(name).toContain(m.name);
      expect(name).toContain(groupNames[m.group]!);
      expect(links[i]).toHaveAccessibleName(
        new RegExp(`${m.number}\\s+${m.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
      );
    });
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('list')).toHaveAccessibleName(
      screen.getByRole('heading', { level: 1 }).textContent ?? '',
    );
  });

  it('US-001/AK-8: shows a polite status while loading, no error and no list', async () => {
    const repo = new InMemoryCatalogRepository(catalog);
    const release = repo.gate();
    setup(repo);
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(deStatus.loading.replace(/\u00a0/g, ' '));
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('list')).toBeNull();
    release();
    expect(await screen.findByRole('list')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('US-001/AK-5: shows an understandable error with a retry button instead of an empty list', async () => {
    for (const kind of ['network', 'http', 'timeout', 'format'] as const) {
      const { unmount } = setup(new InMemoryCatalogRepository(new CatalogLoadError(kind)));
      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(deStatus.error.title);
      expect(alert).toHaveTextContent(deStatus.error[kind]);
      expect(within(alert).getByRole('button', { name: deStatus.error.retry })).toBeVisible();
      expect(screen.queryByRole('list')).toBeNull();
      unmount();
    }
  });

  it('US-020/AK-4: without a stored copy "auth" shows the sign-in notice with a link, no retry', async () => {
    setup(new InMemoryCatalogRepository(new CatalogLoadError('auth')));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(deStatus.auth.title);
    expect(alert).toHaveTextContent(deStatus.auth.hint);
    expect(within(alert).getByRole('link', { name: deStatus.auth.action })).toHaveAttribute(
      'href',
      LOGIN_HREF,
    );
    expect(within(alert).queryByRole('button', { name: deStatus.error.retry })).toBeNull();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('US-001/AK-7: retry replaces the error by the list once the catalog loads', async () => {
    const repo = new InMemoryCatalogRepository(new CatalogLoadError('network'), catalog);
    setup(repo);
    await userEvent.click(await screen.findByRole('button', { name: deStatus.error.retry }));
    expect(await screen.findAllByRole('listitem')).toHaveLength(catalog.materials.length);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(repo.loadCount).toBe(2);
  });

  it('US-001/AK-7: keyboard focus is not lost after retry and ends on the page heading', async () => {
    const repo = new InMemoryCatalogRepository(new CatalogLoadError('network'), catalog);
    setup(repo);
    const button = await screen.findByRole('button', { name: deStatus.error.retry });
    button.focus();
    await userEvent.keyboard('{Enter}');
    await screen.findAllByRole('listitem');
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });

  it('US-001/AK-9: an empty catalog shows the hint instead of an empty page', async () => {
    setup(new InMemoryCatalogRepository(parseCatalog(empty)));
    expect(await screen.findByText(deStatus.empty.title)).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(deStatus.empty.hint);
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('US-007/AK-1: the overview shows the catalog date between heading and search', async () => {
    setup(new InMemoryCatalogRepository(catalog));
    const text = deOffline.catalogVersion.replace(
      '{date}',
      formatDate(catalog.catalogVersion, 'de'),
    );
    const line = await screen.findByText(text);
    const heading = screen.getByRole('heading', { level: 1 });
    const search = screen.getByRole('searchbox');
    expect(heading.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(line.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('US-007/AK-6: error and empty views show no catalog date line', async () => {
    const { unmount } = setup(new InMemoryCatalogRepository(new CatalogLoadError('network')));
    await screen.findByRole('alert');
    expect(screen.queryByText(/Katalogstand/)).toBeNull();
    unmount();
    setup(new InMemoryCatalogRepository(parseCatalog(empty)));
    await screen.findByText(deStatus.empty.title);
    expect(screen.queryByText(/Katalogstand/)).toBeNull();
  });
});
