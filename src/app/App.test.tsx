import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { AppShell } from './AppShell';
import { ErrorBoundary } from './ErrorBoundary';
import { renderWithProviders } from '../test/render';
import { ErrorFallback } from './ErrorFallback';
import { navigate } from './router';
import { useI18n } from '../i18n';
import deTitle from '../i18n/locales/de/title.json';
import frTitle from '../i18n/locales/fr/title.json';
import { parseCatalog } from '../catalog';
import small from '../test/fixtures/small.catalog.json';
import { InMemoryCatalogRepository } from '../test/inMemoryCatalogRepository';

// Task US-001/T1: route mapping, shell landmarks, error boundary.
describe('App routing (US-001/T1)', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState(null, '', '/');
  });

  it('maps overview and unknown paths to the overview, detail to the detail view', async () => {
    const repository = new InMemoryCatalogRepository(parseCatalog(small));
    renderWithProviders(<App repository={repository} />);
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    await screen.findAllByRole('listitem');

    act(() => navigate({ name: 'detail', id: '1.4301' }));
    const material = parseCatalog(small).materials.find((m) => m.id === '1.4301')!;
    expect(
      await screen.findByRole('heading', { level: 1, name: material.name }),
    ).toBeInTheDocument();

    act(() => {
      window.history.replaceState(null, '', '#/nowhere');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('US-001/AK-8: loads the catalog once, not again on route changes', async () => {
    const repository = new InMemoryCatalogRepository(parseCatalog(small));
    renderWithProviders(<App repository={repository} />);
    await screen.findAllByRole('listitem');
    act(() => navigate({ name: 'detail', id: '1.4301' }));
    act(() => navigate({ name: 'overview', query: {} }));
    expect(await screen.findAllByRole('listitem')).not.toHaveLength(0);
    expect(repository.loadCount).toBe(1);
  });

  it('renders the shell with a main landmark', () => {
    renderWithProviders(
      <AppShell>
        <App repository={new InMemoryCatalogRepository(parseCatalog(small))} />
      </AppShell>,
    );
    expect(screen.getByRole('banner')).toHaveTextContent('Werkstoffkompass');
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
  });
});

describe('ErrorBoundary (US-001/T1)', () => {
  function Boom(): never {
    throw new Error('boom');
  }

  it('renders children when nothing fails', () => {
    render(
      <ErrorBoundary>
        <p>ok</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('ok')).toBeInTheDocument();
  });

  it('shows the fallback in an alert region when a child throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary fallback={<span>fallback</span>}>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('fallback');
  });

  it('shows the translated error text via ErrorFallback', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderWithProviders(
      <ErrorBoundary fallback={<ErrorFallback />}>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/\S/);
    vi.restoreAllMocks();
  });
});

function LanguageButtons() {
  const { setLanguage } = useI18n();
  return (
    <button type="button" onClick={() => setLanguage('fr')}>
      switch-fr
    </button>
  );
}

// Task US-014/T1: the document title follows route, catalog state and language.
describe('document title (US-014/T1)', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
    document.title = 'Werkstoffkompass';
  });

  it('US-014/AK-5: the title follows navigation overview -> detail -> back', async () => {
    const catalog = parseCatalog(small);
    const material = catalog.materials.find((m) => m.id === '1.4301')!;
    renderWithProviders(<App repository={new InMemoryCatalogRepository(catalog)} />);
    const overviewTitle = `${deTitle.overview}${deTitle.separator}${deTitle.app}`;
    await waitFor(() => expect(document.title).toBe(overviewTitle));

    act(() => navigate({ name: 'detail', id: material.id }));
    await waitFor(() =>
      expect(document.title).toBe(
        `${material.number} ${material.name}${deTitle.separator}${deTitle.app}`,
      ),
    );

    act(() => navigate({ name: 'overview', query: {} }));
    await waitFor(() => expect(document.title).toBe(overviewTitle));
  });

  it('US-014/AK-3: an unknown material id sets the "not found" title', async () => {
    window.history.replaceState(null, '', '#/material/does-not-exist');
    renderWithProviders(<App repository={new InMemoryCatalogRepository(parseCatalog(small))} />);
    await waitFor(() =>
      expect(document.title).toBe(`${deTitle.notFound}${deTitle.separator}${deTitle.app}`),
    );
  });

  it('US-014/AK-4: while loading, the title is the app name (detail address: plus view name)', async () => {
    window.history.replaceState(null, '', '#/material/1.4301');
    renderWithProviders(<App repository={new InMemoryCatalogRepository(parseCatalog(small))} />);
    expect(document.title).toBe(`${deTitle.material}${deTitle.separator}${deTitle.app}`);
    await waitFor(() => expect(document.title).toContain('1.4301'));
  });

  it('US-014/AK-6: switching the language changes the title without reload', async () => {
    renderWithProviders(
      <>
        <LanguageButtons />
        <App repository={new InMemoryCatalogRepository(parseCatalog(small))} />
      </>,
    );
    await waitFor(() =>
      expect(document.title).toBe(`${deTitle.overview}${deTitle.separator}${deTitle.app}`),
    );
    act(() => screen.getByRole('button', { name: 'switch-fr' }).click());
    await waitFor(() =>
      expect(document.title).toBe(`${frTitle.overview}${frTitle.separator}${frTitle.app}`),
    );
  });
});
