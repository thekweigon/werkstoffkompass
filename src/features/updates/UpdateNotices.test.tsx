import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { CatalogLoadError, parseCatalog } from '../../catalog';
import { LANGUAGE_PREFERENCE_KEY } from '../../i18n';
import type { AppUpdatePort } from '../../platform';
import small from '../../test/fixtures/small.catalog.json';
import {
  InMemoryCatalogRepository,
  InMemorySyncingCatalogRepository,
} from '../../test/inMemoryCatalogRepository';
import type { CheckOutcome } from '../../catalog';
import { formatRoute } from '../../app/router';
import { applyQuery, availableElements } from '../../domain/filter';
import { sortMaterials } from '../../domain/sort';
import deDetail from '../../i18n/locales/de/detail.json';
import { renderWithProviders } from '../../test/render';
import de from '../../i18n/locales/de/updates.json';
import fr from '../../i18n/locales/fr/updates.json';
import deStatus from '../../i18n/locales/de/status.json';
import deOffline from '../../i18n/locales/de/offline.json';

const plain = (text: string) => text.replace(/\u00a0/g, ' ');

/** Fake update port: `fireReady()` simulates a waiting new version. */
function fakePort(opts: { ready?: boolean } = {}) {
  const listeners = new Set<() => void>();
  let ready = opts.ready ?? false;
  const port = {
    register: vi.fn(async () => undefined),
    onUpdateReady: vi.fn((cb: () => void) => {
      listeners.add(cb);
      if (ready) cb();
      return () => {
        listeners.delete(cb);
      };
    }),
    applyUpdate: vi.fn(),
    checkForUpdate: vi.fn(async () => undefined),
  } satisfies AppUpdatePort;
  return {
    port,
    fireReady() {
      ready = true;
      listeners.forEach((cb) => cb());
    },
  };
}

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}

const catalog = () => parseCatalog(small);

describe('UpdateNotices (US-008/T1)', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
    Reflect.deleteProperty(document, 'visibilityState');
  });

  it('US-008/AK-7: shows the app-update notice only when a new version is ready, and does not apply by itself', async () => {
    const { port, fireReady } = fakePort();
    renderWithProviders(
      <App repository={new InMemoryCatalogRepository(catalog())} appUpdatePort={port} />,
    );
    await screen.findAllByRole('listitem');
    expect(screen.queryByText(de.appUpdate.text)).not.toBeInTheDocument();

    act(() => fireReady());
    expect(await screen.findByText(de.appUpdate.text)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: de.appUpdate.action })).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 50));
    expect(port.applyUpdate).not.toHaveBeenCalled();
  });

  it('US-008/AK-7: an update that was ready before mounting is shown, too', async () => {
    const { port } = fakePort({ ready: true });
    renderWithProviders(
      <App repository={new InMemoryCatalogRepository(catalog())} appUpdatePort={port} />,
    );
    expect(await screen.findByText(de.appUpdate.text)).toBeInTheDocument();
  });

  it('US-008/AK-7: returning to the foreground asks the port to check for an update', async () => {
    const { port } = fakePort();
    renderWithProviders(
      <App repository={new InMemoryCatalogRepository(catalog())} appUpdatePort={port} />,
    );
    await screen.findAllByRole('listitem');
    expect(port.checkForUpdate).not.toHaveBeenCalled();
    act(() => setVisibility('hidden'));
    expect(port.checkForUpdate).not.toHaveBeenCalled();
    act(() => setVisibility('visible'));
    await waitFor(() => expect(port.checkForUpdate).toHaveBeenCalledTimes(1));
  });

  it('US-008/AK-8: "Jetzt neu laden" calls applyUpdate on the port', async () => {
    const { port } = fakePort({ ready: true });
    renderWithProviders(
      <App repository={new InMemoryCatalogRepository(catalog())} appUpdatePort={port} />,
    );
    await userEvent.click(await screen.findByRole('button', { name: de.appUpdate.action }));
    expect(port.applyUpdate).toHaveBeenCalledTimes(1);
  });

  it('US-008/AK-10: the notice is available in French, as a status region with a native button', async () => {
    window.localStorage.setItem(LANGUAGE_PREFERENCE_KEY, 'fr');
    const { port } = fakePort({ ready: true });
    renderWithProviders(
      <App repository={new InMemoryCatalogRepository(catalog())} appUpdatePort={port} />,
    );
    const button = await screen.findByRole('button', { name: fr.appUpdate.action });
    expect(button.tagName).toBe('BUTTON');
    expect(button.className).toContain('min-h-tap');
    expect(screen.getByText(fr.appUpdate.text).closest('[role="status"]')).not.toContainElement(
      button,
    );
  });

  it('US-008/AK-11: no notice while loading', async () => {
    const repository = new InMemoryCatalogRepository(catalog());
    const release = repository.gate();
    const { port } = fakePort({ ready: true });
    renderWithProviders(<App repository={repository} appUpdatePort={port} />);
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByText(de.appUpdate.text)).not.toBeInTheDocument();
    release();
    expect(await screen.findByText(de.appUpdate.text)).toBeInTheDocument();
  });

  it('US-008/AK-11: no notice when the catalog cannot be loaded', async () => {
    const { port } = fakePort({ ready: true });
    renderWithProviders(
      <App
        repository={new InMemoryCatalogRepository(new CatalogLoadError('network', 'x'))}
        appUpdatePort={port}
      />,
    );
    await screen.findByRole('alert');
    expect(screen.queryByText(de.appUpdate.text)).not.toBeInTheDocument();
  });

  it('US-008/AK-11: no notice for an empty catalog', async () => {
    const { port } = fakePort({ ready: true });
    renderWithProviders(
      <App
        repository={new InMemoryCatalogRepository({ ...catalog(), materials: [] })}
        appUpdatePort={port}
      />,
    );
    await screen.findByText(deStatus.empty.title);
    expect(screen.queryByText(de.appUpdate.text)).not.toBeInTheDocument();
  });
});
// --- US-008/T2: catalog notice -------------------------------------------------------------

const shown = () => parseCatalog(small);
/** Newer catalog: all aluminium materials are gone (and with them the group filter value). */
const newer = () => {
  const c = parseCatalog(small);
  return {
    ...c,
    catalogVersion: '2099-01-01',
    materials: c.materials.filter((m) => m.group !== 'aluminium'),
  };
};
const snap = (c: ReturnType<typeof shown>, origin: 'stored' | 'network' = 'stored') => ({
  catalog: c,
  text: JSON.stringify(c),
  origin,
});

function syncingApp(outcome: CheckOutcome, opts: { ready?: boolean } = {}) {
  const repo = new InMemorySyncingCatalogRepository(snap(shown()));
  repo.setCheckOutcomes(outcome);
  const { port } = fakePort(opts);
  renderWithProviders(<App repository={repo} appUpdatePort={port} />);
  return repo;
}

const updatedOutcome = (): CheckOutcome => ({
  kind: 'updated',
  snapshot: snap(newer()),
});

describe('UpdateNotices catalog notice (US-008/T2)', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
    Reflect.deleteProperty(document, 'visibilityState');
  });

  it('US-008/AK-2: a pending catalog shows the notice; the session shows the old state unchanged', async () => {
    syncingApp(updatedOutcome());
    expect(await screen.findByText(de.catalogUpdate.text)).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(shown().materials.length);
  });

  it('US-008/AK-2: no notice while nothing is pending', async () => {
    syncingApp({ kind: 'unchanged' });
    await screen.findAllByRole('listitem');
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.queryByText(de.catalogUpdate.text)).not.toBeInTheDocument();
  });

  it('US-008/AK-3: "Jetzt anzeigen" shows the new state, keeps the search and a still valid filter, drops a value that no longer exists', async () => {
    const before = shown();
    const after = newer();
    // a filter value both catalogs offer stays; derived from the data
    const kept = availableElements(after).find((e) => availableElements(before).includes(e))!;
    expect(kept).toBeDefined();
    const term = '1';
    window.history.replaceState(
      null,
      '',
      `/${formatRoute({ name: 'overview', query: { q: term, group: 'aluminium', element: kept } })}`,
    );
    syncingApp(updatedOutcome());
    await screen.findByText(de.catalogUpdate.text);
    const count = (c: typeof before) =>
      applyQuery(sortMaterials(c.materials, c.groups), {
        term,
        group: '',
        element: kept,
        system: '',
      }).length;
    expect(count(after)).not.toBe(count(before));
    await userEvent.click(screen.getByRole('button', { name: de.catalogUpdate.action }));
    await waitFor(() => expect(screen.queryByText(de.catalogUpdate.text)).not.toBeInTheDocument());
    await waitFor(() => expect(window.location.hash).not.toContain('group='));
    expect(window.location.hash).toContain('q=1');
    expect(window.location.hash).toContain(`element=${kept}`);
    // the new state is shown: list size of the new catalog under the same search and filter
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(count(after)));
  });

  it('US-008/AK-4: an open detail of a removed material shows "not found" after applying', async () => {
    const removed = shown().materials.find((m) => m.group === 'aluminium')!;
    window.history.replaceState(null, '', `/${formatRoute({ name: 'detail', id: removed.id })}`);
    syncingApp(updatedOutcome());
    await userEvent.click(await screen.findByRole('button', { name: de.catalogUpdate.action }));
    expect(await screen.findByText(deDetail.notFound.title)).toBeInTheDocument();
  });

  it('US-008/AK-10: the catalog notice is French, a status region with a native 44 px button', async () => {
    window.localStorage.setItem(LANGUAGE_PREFERENCE_KEY, 'fr');
    syncingApp(updatedOutcome());
    const button = await screen.findByRole('button', {
      name: fr.catalogUpdate.action,
    });
    expect(button.tagName).toBe('BUTTON');
    expect(button.className).toContain('min-h-tap');
    expect(screen.getByText(fr.catalogUpdate.text).closest('[role="status"]')).not.toContainElement(
      button,
    );
  });

  it('US-008/AK-10: both notices at once are stacked and both operable', async () => {
    syncingApp(updatedOutcome(), { ready: true });
    expect(await screen.findByRole('button', { name: de.catalogUpdate.action })).toBeEnabled();
    expect(screen.getByRole('button', { name: de.appUpdate.action })).toBeEnabled();
    expect(screen.getAllByRole('status').length).toBeGreaterThanOrEqual(2);
  });

  it('US-008/AK-11: no catalog notice for an empty catalog', async () => {
    const repo = new InMemorySyncingCatalogRepository(snap({ ...shown(), materials: [] }));
    repo.setCheckOutcomes(updatedOutcome());
    renderWithProviders(<App repository={repo} appUpdatePort={fakePort().port} />);
    await screen.findByText(deStatus.empty.title);
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.queryByText(de.catalogUpdate.text)).not.toBeInTheDocument();
  });

  it('US-008/AK-11: no catalog notice when the catalog cannot be loaded', async () => {
    const repo = new InMemorySyncingCatalogRepository(new CatalogLoadError('network', 'x'));
    renderWithProviders(<App repository={repo} appUpdatePort={fakePort().port} />);
    await screen.findByRole('alert');
    expect(screen.queryByText(de.catalogUpdate.text)).not.toBeInTheDocument();
  });
});

// --- US-008/T2 review: one announcement per trigger, focus, stale results ------------------

const failedOutcome = (): CheckOutcome => ({
  kind: 'failed',
  error: new CatalogLoadError('format', 'invalid'),
});

/** Effective live regions (not `aria-live="off"`) that received non-empty text while watching. */
function watchAnnouncements() {
  const heard = new Set<Element>();
  const collect = (records: MutationRecord[]) => {
    for (const r of records) {
      const node = r.target.nodeType === 1 ? (r.target as Element) : r.target.parentElement;
      const region = node?.closest('[aria-live], [role="status"]');
      if (!region || region.getAttribute('aria-live') === 'off') continue;
      // the progress text ("checking") is a separate, expected announcement
      const text = plain(region.textContent?.trim() ?? '');
      if (text && text !== plain(de.check.checking)) heard.add(region);
    }
  };
  const observer = new MutationObserver(collect);
  observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  return () => {
    collect(observer.takeRecords());
    observer.disconnect();
    return heard;
  };
}

/** App with a stored catalog: the automatic check at start delivers `first`, later checks `next`. */
async function appWithChecks(first: CheckOutcome, ...next: CheckOutcome[]) {
  const repo = new InMemorySyncingCatalogRepository(snap(shown()));
  repo.setCheckOutcomes(first, ...next);
  renderWithProviders(<App repository={repo} appUpdatePort={fakePort().port} />);
  await screen.findAllByRole('listitem');
  await waitFor(() => expect(repo.checkCount).toBe(1));
  return repo;
}

describe('US-008/T2 review: announcements', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
    Reflect.deleteProperty(document, 'visibilityState');
  });

  it('US-008/AK-5: a manual check ending offline is announced once (result, not the offline hint)', async () => {
    const offline: CheckOutcome = { kind: 'offline', error: new CatalogLoadError('network', 'x') };
    await appWithChecks({ kind: 'unchanged' }, offline);
    const done = watchAnnouncements();
    await userEvent.click(screen.getByRole('button', { name: de.check.action }));
    expect(await screen.findByText(plain(de.check.offline))).toBeInTheDocument();
    expect(await screen.findByText(deOffline.offlineHint)).toBeInTheDocument();
    const heard = done();
    expect([...heard]).toEqual([screen.getByTestId('check-result')]);
    expect(screen.getByTestId('offline-hint')).toHaveAttribute('aria-live', 'off');
  });

  it('US-008/AK-5: a manual check that brings a new catalog is announced once (the notice)', async () => {
    await appWithChecks({ kind: 'unchanged' }, updatedOutcome());
    const done = watchAnnouncements();
    await userEvent.click(screen.getByRole('button', { name: de.check.action }));
    await screen.findByRole('button', { name: de.catalogUpdate.action });
    const notice = screen
      .getAllByRole('status')
      .find((r) => r.textContent === de.catalogUpdate.text);
    await waitFor(() =>
      expect(screen.getByTestId('check-result')).toHaveTextContent(de.check.updated),
    );
    const heard = done();
    expect([...heard]).toEqual([notice]);
  });

  it('US-008/AK-5: a manual check for an already known new catalog is announced once (the result)', async () => {
    await appWithChecks(updatedOutcome(), { kind: 'unchanged' });
    await screen.findByText(de.catalogUpdate.text);
    const done = watchAnnouncements();
    await userEvent.click(screen.getByRole('button', { name: de.check.action }));
    await waitFor(() =>
      expect(screen.getByTestId('check-result')).toHaveTextContent(de.check.updated),
    );
    expect([...done()]).toEqual([screen.getByTestId('check-result')]);
  });

  it('US-008/AK-5: a delivery that is not news is reported as current, not as a new catalog', async () => {
    await appWithChecks({ kind: 'unchanged' }, { kind: 'unsaved', snapshot: snap(shown()) });
    await userEvent.click(screen.getByRole('button', { name: de.check.action }));
    await waitFor(() =>
      expect(screen.getByTestId('check-result')).toHaveTextContent(de.check.current),
    );
    expect(screen.queryByText(de.catalogUpdate.text)).not.toBeInTheDocument();
  });

  it('US-008/AK-3: after applying, the old check result is gone', async () => {
    await appWithChecks(updatedOutcome(), { kind: 'unchanged' });
    await screen.findByText(de.catalogUpdate.text);
    await userEvent.click(screen.getByRole('button', { name: de.check.action }));
    await waitFor(() =>
      expect(screen.getByTestId('check-result')).toHaveTextContent(de.check.updated),
    );
    await userEvent.click(screen.getByRole('button', { name: de.catalogUpdate.action }));
    await waitFor(() => expect(screen.getByTestId('check-result')).toBeEmptyDOMElement());
  });
});

describe('US-008/T2 review: focus and address', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
    Reflect.deleteProperty(document, 'visibilityState');
  });

  it('US-008/AK-3: after "Jetzt anzeigen" in the overview the focus is on the heading', async () => {
    syncingApp(updatedOutcome());
    await userEvent.click(await screen.findByRole('button', { name: de.catalogUpdate.action }));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
  });

  it('US-008/AK-3: after "Jetzt anzeigen" in a detail view that still exists the focus is on its heading', async () => {
    const kept = shown().materials.find((m) => m.group !== 'aluminium')!;
    window.history.replaceState(null, '', `/${formatRoute({ name: 'detail', id: kept.id })}`);
    syncingApp(updatedOutcome());
    await userEvent.click(await screen.findByRole('button', { name: de.catalogUpdate.action }));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(kept.name);
  });

  it('US-008/AK-4: after "Jetzt anzeigen" for a removed material the focus is on "not found"', async () => {
    const removed = shown().materials.find((m) => m.group === 'aluminium')!;
    window.history.replaceState(null, '', `/${formatRoute({ name: 'detail', id: removed.id })}`);
    syncingApp(updatedOutcome());
    await userEvent.click(await screen.findByRole('button', { name: de.catalogUpdate.action }));
    const heading = await screen.findByRole('heading', { name: deDetail.notFound.title });
    await waitFor(() => expect(heading).toHaveFocus());
  });

  it('US-008/AK-6: after "Erneut versuchen" the focus stays on the check button', async () => {
    await appWithChecks({ kind: 'unchanged' }, failedOutcome(), { kind: 'unchanged' });
    await userEvent.click(screen.getByRole('button', { name: de.check.action }));
    await userEvent.click(await screen.findByRole('button', { name: de.check.retry }));
    await screen.findByText(de.check.current);
    expect(screen.getByRole('button', { name: de.check.action })).toHaveFocus();
  });

  it('US-008/AK-3: a filter value removed by a newer catalog applied in the detail view is gone after returning (US-002/AK-11)', async () => {
    window.history.replaceState(
      null,
      '',
      `/${formatRoute({ name: 'overview', query: { group: 'aluminium' } })}`,
    );
    syncingApp(updatedOutcome());
    await screen.findByText(de.catalogUpdate.text);
    const link = screen.getAllByRole('link')[0]!;
    await userEvent.click(link);
    await userEvent.click(await screen.findByRole('button', { name: de.catalogUpdate.action }));
    await screen.findByRole('heading', { name: deDetail.notFound.title });
    expect(window.location.hash).toContain('/material/');
    await userEvent.click(screen.getByRole('button', { name: deDetail.back }));
    await screen.findAllByRole('listitem');
    await waitFor(() => expect(window.location.hash).not.toContain('group='));
  });

  it('US-002/AK-11: the first catalog of a session leaves an unknown filter value in the address', async () => {
    window.history.replaceState(
      null,
      '',
      `/${formatRoute({ name: 'overview', query: { group: 'unknown-group' } })}`,
    );
    syncingApp({ kind: 'unchanged' });
    await screen.findAllByRole('listitem');
    await new Promise((r) => setTimeout(r, 30));
    expect(window.location.hash).toContain('group=unknown-group');
  });

  it('US-008/AK-10: the buttons of the notices are described by the notice text', async () => {
    syncingApp(updatedOutcome(), { ready: true });
    for (const [action, text] of [
      [de.catalogUpdate.action, de.catalogUpdate.text],
      [de.appUpdate.action, de.appUpdate.text],
    ] as const) {
      const button = await screen.findByRole('button', { name: action });
      expect(button).toHaveAccessibleDescription(text);
    }
  });

  it('US-008/AK-10: without a visible notice the regions stay present but take no room', async () => {
    syncingApp({ kind: 'unchanged' });
    await screen.findAllByRole('listitem');
    const regions = screen
      .getAllByRole('status')
      .filter((r) => r.closest('[data-testid]') === null && r.parentElement?.className === '');
    expect(regions.length).toBeGreaterThanOrEqual(2);
    for (const region of regions) {
      expect(region).toBeEmptyDOMElement();
      expect(region.parentElement?.parentElement?.className ?? '').not.toMatch(/\b(pt|py|gap)-/);
    }
  });
});

describe('US-008/Nachreview: Prüfergebnis und Sync-Status', () => {
  const offlineOutcome = (): CheckOutcome => ({
    kind: 'offline',
    error: new CatalogLoadError('network', 'x'),
  });

  beforeEach(() => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
    Reflect.deleteProperty(document, 'visibilityState');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Moves the clock past the 60 s throttle of automatic checks. */
  function advanceClock() {
    const base = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(base + 61_000);
  }

  it('US-007/AK-7: after a manual "current" a later automatic offline check is announced by the hint', async () => {
    const repo = await appWithChecks(
      { kind: 'unchanged' },
      { kind: 'unchanged' },
      offlineOutcome(),
    );
    await userEvent.click(screen.getByRole('button', { name: de.check.action }));
    await waitFor(() =>
      expect(screen.getByTestId('check-result')).toHaveTextContent(de.check.current),
    );
    advanceClock();
    act(() => setVisibility('hidden'));
    act(() => setVisibility('visible'));
    await waitFor(() => expect(repo.checkCount).toBe(3));
    const hint = await screen.findByText(deOffline.offlineHint);
    expect(hint).toHaveAttribute('aria-live', 'polite');
    await waitFor(() => expect(screen.getByTestId('check-result')).toBeEmptyDOMElement());
  });

  it('US-007/AK-4: after a manual "offline" a later successful automatic check clears the result and the hint', async () => {
    const repo = await appWithChecks({ kind: 'unchanged' }, offlineOutcome(), {
      kind: 'unchanged',
    });
    await userEvent.click(screen.getByRole('button', { name: de.check.action }));
    await screen.findByText(plain(de.check.offline));
    advanceClock();
    act(() => void window.dispatchEvent(new Event('online')));
    await waitFor(() => expect(repo.checkCount).toBe(3));
    await waitFor(() => expect(screen.getByTestId('check-result')).toBeEmptyDOMElement());
    expect(screen.queryByText(deOffline.offlineHint)).not.toBeInTheDocument();
  });
});
