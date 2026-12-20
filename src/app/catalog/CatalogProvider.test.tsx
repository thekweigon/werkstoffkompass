import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useEffect } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CatalogLoadError,
  parseCatalog,
  type CatalogSnapshot,
  type CheckOutcome,
} from '../../catalog';
import { sortMaterials } from '../../domain/sort';
import {
  InMemoryCatalogRepository,
  InMemorySyncingCatalogRepository,
} from '../../test/inMemoryCatalogRepository';
import empty from '../../test/fixtures/empty.catalog.json';
import small from '../../test/fixtures/small.catalog.json';
import { CatalogProvider, useCatalog } from './index';

const catalog = parseCatalog(small);

function Probe() {
  const { state, retry } = useCatalog();
  return (
    <div>
      <p data-testid="status">{state.status}</p>
      {state.status === 'ready' && <p data-testid="count">{state.sorted.length}</p>}
      {state.status === 'ready' && (
        <p data-testid="ids">{state.sorted.map((m) => m.id).join(',')}</p>
      )}
      {state.status === 'error' && <p data-testid="kind">{state.error.kind}</p>}
      <button onClick={retry}>retry</button>
    </div>
  );
}

function setup(repo: InMemoryCatalogRepository, strict = false) {
  const ui = (
    <CatalogProvider repository={repo}>
      <Probe />
    </CatalogProvider>
  );
  return render(strict ? <StrictMode>{ui}</StrictMode> : ui);
}

describe('CatalogProvider', () => {
  it('US-001/AK-8: shows loading first, then ready with the sorted materials', async () => {
    const repo = new InMemoryCatalogRepository(catalog);
    const release = repo.gate();
    setup(repo);
    expect(screen.getByTestId('status')).toHaveTextContent('loading');
    expect(screen.queryByTestId('kind')).toBeNull();
    release();
    expect(await screen.findByTestId('count')).toHaveTextContent(String(catalog.materials.length));
    expect(screen.getByTestId('ids')).toHaveTextContent(
      sortMaterials(catalog.materials, catalog.groups)
        .map((m) => m.id)
        .join(','),
    );
  });

  it('US-001/AK-5: exposes the error of a failed load', async () => {
    const repo = new InMemoryCatalogRepository(new CatalogLoadError('http'));
    setup(repo);
    expect(await screen.findByTestId('kind')).toHaveTextContent('http');
  });

  it('US-001/AK-5: wraps unexpected errors as network error', async () => {
    const repo = new InMemoryCatalogRepository(new Error('boom'));
    setup(repo);
    expect(await screen.findByTestId('kind')).toHaveTextContent('network');
  });

  it('US-001/AK-7: retry shows loading again and then the catalog', async () => {
    const repo = new InMemoryCatalogRepository(new CatalogLoadError('network'), catalog);
    setup(repo);
    await screen.findByTestId('kind');

    const release = repo.gate();
    await userEvent.click(screen.getByRole('button', { name: 'retry' }));
    expect(screen.getByTestId('status')).toHaveTextContent('loading');
    expect(screen.queryByTestId('kind')).toBeNull();
    release();
    expect(await screen.findByTestId('count')).toHaveTextContent(String(catalog.materials.length));
    expect(repo.loadCount).toBe(2);
  });

  it('US-001/AK-9: an empty catalog is ready with no materials', async () => {
    const repo = new InMemoryCatalogRepository(parseCatalog(empty));
    setup(repo);
    expect(await screen.findByTestId('count')).toHaveTextContent('0');
  });

  it('US-001/AK-8: loads exactly once, also across re-renders', async () => {
    const repo = new InMemoryCatalogRepository(catalog);
    const { rerender } = setup(repo);
    await screen.findByTestId('count');
    rerender(
      <CatalogProvider repository={repo}>
        <Probe />
      </CatalogProvider>,
    );
    await act(async () => {});
    expect(repo.loadCount).toBe(1);
  });

  it('US-001/AK-8: works under StrictMode (double effect) and ends in ready', async () => {
    const repo = new InMemoryCatalogRepository(catalog);
    setup(repo, true);
    expect(await screen.findByTestId('count')).toHaveTextContent(String(catalog.materials.length));
  });

  it('US-001/AK-8: useCatalog outside the provider fails with a clear error', () => {
    const spy = console.error;
    console.error = () => {};
    try {
      expect(() => render(<Probe />)).toThrow(/CatalogProvider/);
    } finally {
      console.error = spy;
    }
  });
});

// --- Offline behaviour (US-006) ---------------------------------------------------------------

const newCatalog = parseCatalog({ ...small, materials: small.materials.slice(1) });
const stored = (text = 'A'): CatalogSnapshot => ({ catalog, text, origin: 'stored' });
const fresh = (text = 'B'): CatalogSnapshot => ({ catalog: newCatalog, text, origin: 'stored' });
const updated = (snapshot = fresh()): CheckOutcome => ({ kind: 'updated', snapshot });

let lastValue: ReturnType<typeof useCatalog>;

function SyncProbe() {
  const value = useCatalog();
  useEffect(() => {
    lastValue = value;
  });
  const { state, sync, pending } = value;
  return (
    <div>
      <p data-testid="status">{state.status}</p>
      {state.status === 'ready' && <p data-testid="count">{state.sorted.length}</p>}
      {state.status === 'ready' && <p data-testid="origin">{state.origin}</p>}
      {state.status === 'error' && <p data-testid="kind">{state.error.kind}</p>}
      <p data-testid="sync">{sync.status}</p>
      <p data-testid="pending">{pending ? String(pending.catalog.materials.length) : 'none'}</p>
    </div>
  );
}

function setupSync(repo: InMemorySyncingCatalogRepository) {
  return render(
    <CatalogProvider repository={repo}>
      <SyncProbe />
    </CatalogProvider>,
  );
}

const sameCount = String(catalog.materials.length);
const newCount = String(newCatalog.materials.length);

describe('CatalogProvider offline behaviour', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    // Remove the own-property override of the visibility tests (back to the jsdom getter).
    Reflect.deleteProperty(document, 'visibilityState');
  });

  it('US-006/AK-1: shows the stored state as "stored" and checks once in the background', async () => {
    const repo = new InMemorySyncingCatalogRepository(stored());
    setupSync(repo);
    expect(await screen.findByTestId('count')).toHaveTextContent(sameCount);
    expect(screen.getByTestId('origin')).toHaveTextContent('stored');
    await vi.waitFor(() => expect(screen.getByTestId('sync')).toHaveTextContent('current'));
    expect(repo.openCount).toBe(1);
    expect(repo.checkCount).toBe(1);
  });

  it('US-006/AK-6: the list appears while the background check is still running', async () => {
    const repo = new InMemorySyncingCatalogRepository(stored());
    const release = repo.gateCheck();
    setupSync(repo);
    expect(await screen.findByTestId('count')).toHaveTextContent(sameCount);
    expect(screen.getByTestId('sync')).toHaveTextContent('checking');
    release();
    await vi.waitFor(() => expect(screen.getByTestId('sync')).toHaveTextContent('current'));
  });

  it('US-006/AK-7: a newer state becomes pending; list, origin and sorting of the session stay unchanged', async () => {
    const repo = new InMemorySyncingCatalogRepository(stored());
    repo.setCheckOutcomes(updated());
    setupSync(repo);
    await vi.waitFor(() => expect(screen.getByTestId('pending')).toHaveTextContent(newCount));
    expect(screen.getByTestId('count')).toHaveTextContent(sameCount);
    expect(screen.getByTestId('sync')).toHaveTextContent('current');
  });

  it('US-006/AK-7: applyPending shows the new state without reload and clears pending', async () => {
    const repo = new InMemorySyncingCatalogRepository(stored());
    repo.setCheckOutcomes(updated());
    setupSync(repo);
    await vi.waitFor(() => expect(screen.getByTestId('pending')).toHaveTextContent(newCount));
    act(() => lastValue.applyPending());
    expect(screen.getByTestId('count')).toHaveTextContent(newCount);
    expect(screen.getByTestId('origin')).toHaveTextContent('stored');
    expect(screen.getByTestId('pending')).toHaveTextContent('none');
    expect(repo.openCount).toBe(1);
    act(() => lastValue.applyPending()); // nothing pending: no-op
    expect(screen.getByTestId('count')).toHaveTextContent(newCount);
  });

  it('US-006/AK-8: failed or offline checks leave the list unchanged and show no error state', async () => {
    for (const kind of ['offline', 'failed'] as const) {
      const repo = new InMemorySyncingCatalogRepository(stored());
      const error = new CatalogLoadError(kind === 'offline' ? 'network' : 'format');
      repo.setCheckOutcomes({ kind, error });
      const { unmount } = setupSync(repo);
      await vi.waitFor(() => expect(screen.getByTestId('sync')).toHaveTextContent(kind));
      expect(screen.getByTestId('status')).toHaveTextContent('ready');
      expect(screen.getByTestId('count')).toHaveTextContent(sameCount);
      expect(screen.getByTestId('pending')).toHaveTextContent('none');
      expect(lastValue.sync.error).toBe(error);
      unmount();
    }
  });

  it('US-020/AK-1: an "auth" check sets sync.auth (not offline), keeps the list; a later successful check clears it (AK-6)', async () => {
    const repo = new InMemorySyncingCatalogRepository(stored());
    const error = new CatalogLoadError('auth');
    repo.setCheckOutcomes({ kind: 'auth', error }, { kind: 'unchanged' });
    setupSync(repo);
    await vi.waitFor(() => expect(screen.getByTestId('sync')).toHaveTextContent('auth'));
    expect(lastValue.sync).toMatchObject({ auth: true, offline: false, error });
    expect(screen.getByTestId('status')).toHaveTextContent('ready');
    expect(screen.getByTestId('count')).toHaveTextContent(sameCount);
    await act(async () => {
      await lastValue.checkNow();
    });
    expect(lastValue.sync).toMatchObject({ status: 'current', auth: false, offline: false });
  });

  it('US-020/AK-4: without a stored copy an "auth" answer ends in the error state with kind "auth"', async () => {
    setup(new InMemoryCatalogRepository(new CatalogLoadError('auth')));
    expect(await screen.findByTestId('kind')).toHaveTextContent('auth');
  });

  it('US-006/AK-8: an unexpected exception in check() becomes sync "failed", not a crash', async () => {
    const repo = new InMemorySyncingCatalogRepository(stored());
    vi.spyOn(repo, 'check').mockRejectedValue(new Error('boom'));
    setupSync(repo);
    await vi.waitFor(() => expect(screen.getByTestId('sync')).toHaveTextContent('failed'));
    expect(screen.getByTestId('status')).toHaveTextContent('ready');
  });

  it('US-006/AK-9: unchanged content shows and stores nothing', async () => {
    const repo = new InMemorySyncingCatalogRepository(stored());
    repo.setCheckOutcomes({ kind: 'unchanged' });
    setupSync(repo);
    await vi.waitFor(() => expect(screen.getByTestId('sync')).toHaveTextContent('current'));
    expect(screen.getByTestId('pending')).toHaveTextContent('none');
  });

  it('US-006/AK-10: an unsaved copy equal to the shown one is not news; a different one is held as pending', async () => {
    const same = new InMemorySyncingCatalogRepository(stored('A'));
    same.setCheckOutcomes({ kind: 'unsaved', snapshot: { ...stored('A'), origin: 'network' } });
    const { unmount } = setupSync(same);
    await vi.waitFor(() => expect(screen.getByTestId('sync')).toHaveTextContent('current'));
    expect(screen.getByTestId('pending')).toHaveTextContent('none');
    unmount();

    const other = new InMemorySyncingCatalogRepository(stored('A'));
    other.setCheckOutcomes({ kind: 'unsaved', snapshot: { ...fresh('B'), origin: 'network' } });
    setupSync(other);
    await vi.waitFor(() => expect(screen.getByTestId('pending')).toHaveTextContent(newCount));
  });

  it('US-006/AK-10: a start from the network (no stored state) does not trigger a background check', async () => {
    const repo = new InMemorySyncingCatalogRepository({ ...stored(), origin: 'network' });
    setupSync(repo);
    expect(await screen.findByTestId('origin')).toHaveTextContent('network');
    await act(async () => {});
    expect(repo.checkCount).toBe(0);
    expect(screen.getByTestId('sync')).toHaveTextContent('idle');
  });

  it('US-006/AK-5: without a stored state and without network the error state appears; retry loads again', async () => {
    const repo = new InMemorySyncingCatalogRepository(new CatalogLoadError('network'));
    setupSync(repo);
    expect(await screen.findByTestId('kind')).toHaveTextContent('network');
    repo.setOpened(stored());
    act(() => lastValue.retry());
    expect(await screen.findByTestId('count')).toHaveTextContent(sameCount);
    expect(repo.openCount).toBe(2);
  });

  it('US-006/AK-5: an unexpected error from open() is wrapped as network error', async () => {
    const repo = new InMemorySyncingCatalogRepository(new Error('boom'));
    setupSync(repo);
    expect(await screen.findByTestId('kind')).toHaveTextContent('network');
  });

  it('US-006/AK-7: checkNow reports a result; with pending, "unchanged" is reported as "updated"', async () => {
    const repo = new InMemorySyncingCatalogRepository(stored());
    repo.setCheckOutcomes(updated(), { kind: 'unchanged' });
    setupSync(repo);
    await vi.waitFor(() => expect(screen.getByTestId('pending')).toHaveTextContent(newCount));
    let outcome!: CheckOutcome;
    await act(async () => {
      outcome = await lastValue.checkNow();
    });
    expect(outcome.kind).toBe('updated');
    expect(repo.checkCount).toBe(2);
  });

  for (const kind of ['updated', 'unsaved'] as const) {
    it(`US-008/AK-5: checkNow reports "unchanged" when the "${kind}" copy equals the shown text (not news)`, async () => {
      let now = 1_000_000;
      vi.spyOn(Date, 'now').mockImplementation(() => now);
      const repo = new InMemorySyncingCatalogRepository(stored('A'));
      repo.setCheckOutcomes({ kind: 'unchanged' }, { kind, snapshot: stored('A') });
      setupSync(repo);
      await vi.waitFor(() => expect(screen.getByTestId('sync')).toHaveTextContent('current'));
      now += 61_000;
      let outcome!: CheckOutcome;
      await act(async () => {
        outcome = await lastValue.checkNow();
      });
      expect(repo.checkCount).toBe(2);
      expect(outcome).toEqual({ kind: 'unchanged' });
      expect(lastValue.pending).toBeNull();
    });
  }

  it('US-008/AK-5: checkNow reports "unchanged" when a taken-back delivery withdraws the pending state', async () => {
    let now = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const repo = new InMemorySyncingCatalogRepository(stored('A'));
    repo.setCheckOutcomes(updated(fresh('B')), updated(stored('A')));
    setupSync(repo);
    await vi.waitFor(() => expect(screen.getByTestId('pending')).toHaveTextContent(newCount));
    now += 61_000;
    let outcome!: CheckOutcome;
    await act(async () => {
      outcome = await lastValue.checkNow();
    });
    expect(outcome).toEqual({ kind: 'unchanged' });
  });

  it('US-008/AK-3: generation counts applied states and starts at 0', async () => {
    const repo = new InMemorySyncingCatalogRepository(stored());
    repo.setCheckOutcomes(updated());
    setupSync(repo);
    await vi.waitFor(() => expect(screen.getByTestId('pending')).toHaveTextContent(newCount));
    expect(lastValue.generation).toBe(0);
    act(() => lastValue.applyPending());
    expect(lastValue.generation).toBe(1);
  });

  it('US-006/AK-9: checkNow without pending reports "unchanged"', async () => {
    const repo = new InMemorySyncingCatalogRepository(stored());
    setupSync(repo);
    await vi.waitFor(() => expect(screen.getByTestId('sync')).toHaveTextContent('current'));
    let outcome!: CheckOutcome;
    await act(async () => {
      outcome = await lastValue.checkNow();
    });
    expect(outcome).toEqual({ kind: 'unchanged' });
  });

  it('US-006/AK-7: a running check is not started twice', async () => {
    const repo = new InMemorySyncingCatalogRepository(stored());
    const release = repo.gateCheck();
    setupSync(repo);
    await screen.findByTestId('count');
    await act(async () => {
      void lastValue.checkNow();
      void lastValue.checkNow();
    });
    release();
    await vi.waitFor(() => expect(screen.getByTestId('sync')).toHaveTextContent('current'));
    expect(repo.checkCount).toBe(1);
  });

  it('US-006/AK-7: resume and online trigger a check at most once per 60 s, never while checking', async () => {
    let now = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const repo = new InMemorySyncingCatalogRepository(stored());
    setupSync(repo);
    await vi.waitFor(() => expect(repo.checkCount).toBe(1));
    await vi.waitFor(() => expect(screen.getByTestId('sync')).toHaveTextContent('current'));

    now += 59_000;
    act(() => void window.dispatchEvent(new Event('online')));
    expect(repo.checkCount).toBe(1);

    now += 1_000;
    const release = repo.gateCheck();
    act(() => void window.dispatchEvent(new Event('online')));
    await vi.waitFor(() => expect(repo.checkCount).toBe(2));
    now += 120_000;
    act(() => void window.dispatchEvent(new Event('online'))); // still checking
    expect(repo.checkCount).toBe(2);
    release();
    await vi.waitFor(() => expect(screen.getByTestId('sync')).toHaveTextContent('current'));

    now += 61_000;
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    await vi.waitFor(() => expect(repo.checkCount).toBe(3));
  });

  it('US-006/AK-7: retry drops a pending state of the previous session', async () => {
    const repo = new InMemorySyncingCatalogRepository(stored());
    repo.setCheckOutcomes(updated(), { kind: 'unchanged' });
    setupSync(repo);
    await vi.waitFor(() => expect(screen.getByTestId('pending')).toHaveTextContent(newCount));
    act(() => lastValue.retry());
    await vi.waitFor(() => expect(screen.getByTestId('pending')).toHaveTextContent('none'));
  });

  it('US-006/AK-7: a later check delivering the shown text again withdraws the pending state', async () => {
    let now = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const repo = new InMemorySyncingCatalogRepository(stored('A'));
    repo.setCheckOutcomes(updated(fresh('B')), updated(stored('A')));
    setupSync(repo);
    await vi.waitFor(() => expect(screen.getByTestId('pending')).toHaveTextContent(newCount));
    now += 61_000;
    await act(async () => {
      await lastValue.checkNow();
    });
    expect(repo.checkCount).toBe(2);
    expect(screen.getByTestId('pending')).toHaveTextContent('none');
    expect(lastValue.pending).toBeNull();
  });

  it('US-006/AK-7: when the check of an old session ends, it does not release the check of the new session', async () => {
    const repo = new InMemorySyncingCatalogRepository(stored());
    const releases: Array<() => void> = [];
    const check = vi.spyOn(repo, 'check').mockImplementation(
      () =>
        new Promise<CheckOutcome>((resolve) => {
          releases.push(() => resolve({ kind: 'unchanged' }));
        }),
    );
    setupSync(repo);
    await vi.waitFor(() => expect(check).toHaveBeenCalledTimes(1));
    act(() => lastValue.retry());
    await vi.waitFor(() => expect(check).toHaveBeenCalledTimes(2)); // new session, new check
    await act(async () => {
      releases[0]!(); // the old (aborted) check ends first
    });
    await act(async () => {
      void lastValue.checkNow(); // must join the running check of the new session
    });
    expect(check).toHaveBeenCalledTimes(2);
    await act(async () => {
      releases[1]!();
    });
    await vi.waitFor(() => expect(screen.getByTestId('sync')).toHaveTextContent('current'));
  });

  it('US-006/AK-7: a start from the network counts as a check (no double check on resume within 60 s)', async () => {
    const now = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const repo = new InMemorySyncingCatalogRepository({ ...stored(), origin: 'network' });
    setupSync(repo);
    await screen.findByTestId('origin');
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    act(() => void window.dispatchEvent(new Event('online')));
    await act(async () => {});
    expect(repo.checkCount).toBe(0);
  });
});
