import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryCatalogStore } from '../platform';
import invalidRuleRefGroup from '../test/fixtures/invalid-rule-ref-group.json';
import unknownMajor from '../test/fixtures/invalid-unknown-major.json';
import small from '../test/fixtures/small.catalog.json';
import { CatalogLoadError } from './errors';
import { HttpCatalogRepository } from './httpCatalogRepository';
import type { FetchedCatalog } from './httpCatalogRepository';
import {
  OfflineFirstCatalogRepository,
  isSyncingRepository,
  type SnapshotStore,
} from './offlineCatalogRepository';
import { parseCatalog } from './parseCatalog';

const textA = JSON.stringify(small);
// Derived in memory (never a checked-in file): one material less.
const smallLess = { ...small, materials: small.materials.slice(1) };
const textB = JSON.stringify(smallLess);
const fetchedA: FetchedCatalog = { catalog: parseCatalog(small), text: textA };
const fetchedB: FetchedCatalog = { catalog: parseCatalog(smallLess), text: textB };
const SAVED = '2026-12-10T08:00:00.000Z';
const stored = (text: string) => ({ text, savedAt: SAVED });
const fixedNow = () => new Date('2026-12-10T12:00:00.000Z');

function setup(options: { remote?: () => Promise<FetchedCatalog>; entry?: string | null } = {}) {
  const store = createMemoryCatalogStore(options.entry == null ? null : stored(options.entry));
  const write = vi.spyOn(store, 'write');
  const clear = vi.spyOn(store, 'clear');
  const fetchCatalog = vi.fn(options.remote ?? (() => Promise.resolve(fetchedA)));
  const repo = new OfflineFirstCatalogRepository({ fetchCatalog }, store, fixedNow);
  return { repo, store, write, clear, fetchCatalog };
}

describe('OfflineFirstCatalogRepository.open', () => {
  it('US-006/AK-1: a valid stored state is returned as "stored" without any network call', async () => {
    const { repo, fetchCatalog, write } = setup({ entry: textA });
    const snapshot = await repo.open();
    expect(snapshot.origin).toBe('stored');
    expect(snapshot.catalog.materials).toHaveLength(small.materials.length);
    expect(snapshot.text).toBe(textA);
    expect(fetchCatalog).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
  });

  it('US-006/AK-6: does not wait for a network that never answers when a state is stored', async () => {
    const { repo } = setup({ entry: textA, remote: () => new Promise<FetchedCatalog>(() => {}) });
    await expect(repo.open()).resolves.toMatchObject({ origin: 'stored' });
  });

  it('US-006/AK-5: empty store and network failure end in the load error, never an empty list', async () => {
    const error = new CatalogLoadError('network');
    const { repo } = setup({ remote: () => Promise.reject(error) });
    await expect(repo.open()).rejects.toBe(error);
  });

  it('US-006/AK-5: empty store: fetches, saves the exact text and reports "network"', async () => {
    const { repo, write, store } = setup();
    const snapshot = await repo.open();
    expect(snapshot.origin).toBe('network');
    expect(write).toHaveBeenCalledWith({ text: textA, savedAt: fixedNow().toISOString() });
    expect(await store.read()).toEqual({ text: textA, savedAt: fixedNow().toISOString() });
  });

  it('US-006/AK-10: an unavailable store (write fails) still shows the network catalog', async () => {
    const store: SnapshotStore = {
      read: () => Promise.resolve(null),
      write: () => Promise.resolve(false),
      clear: () => Promise.resolve(),
    };
    const repo = new OfflineFirstCatalogRepository(
      { fetchCatalog: () => Promise.resolve(fetchedA) },
      store,
    );
    await expect(repo.open()).resolves.toMatchObject({ origin: 'network', text: textA });
  });

  it('US-006/AK-11: a damaged stored text is discarded and the catalog loaded from the network', async () => {
    const { repo, clear, fetchCatalog, store } = setup({ entry: '{' });
    const snapshot = await repo.open();
    expect(clear).toHaveBeenCalledOnce();
    expect(fetchCatalog).toHaveBeenCalledOnce();
    expect(snapshot.origin).toBe('network');
    expect((await store.read())?.text).toBe(textA);
  });

  it('US-006/AK-11: a stored text with an unknown major version is discarded; offline this is the load error', async () => {
    const error = new CatalogLoadError('network');
    const { repo, clear, store } = setup({
      entry: JSON.stringify(unknownMajor),
      remote: () => Promise.reject(error),
    });
    await expect(repo.open()).rejects.toBe(error);
    expect(clear).toHaveBeenCalledOnce();
    expect(await store.read()).toBeNull();
  });

  it('US-006/AK-11: a stored text that fails the integrity rules is discarded', async () => {
    const { repo, clear } = setup({ entry: JSON.stringify(invalidRuleRefGroup) });
    await repo.open();
    expect(clear).toHaveBeenCalledOnce();
  });

  it('US-006/AK-1: load() keeps the CatalogRepository contract', async () => {
    const { repo } = setup({ entry: textA });
    expect((await repo.load()).materials).toHaveLength(small.materials.length);
  });

  it('US-006/AK-1: isSyncingRepository tells offline-capable repositories apart', () => {
    expect(isSyncingRepository(setup().repo)).toBe(true);
    expect(isSyncingRepository({ load: () => Promise.resolve(fetchedA.catalog) })).toBe(false);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('OfflineFirstCatalogRepository.check', () => {
  it('US-006/AK-7: different valid content is saved and reported as "updated"', async () => {
    const { repo, store, write } = setup({ entry: textA, remote: () => Promise.resolve(fetchedB) });
    const outcome = await repo.check();
    expect(outcome.kind).toBe('updated');
    expect(outcome.kind === 'updated' && outcome.snapshot.text).toBe(textB);
    expect(outcome.kind === 'updated' && outcome.snapshot.catalog.materials).toHaveLength(
      smallLess.materials.length,
    );
    expect(write).toHaveBeenCalledOnce();
    expect((await store.read())?.text).toBe(textB);
  });

  it('US-006/AK-9: identical content is "unchanged" and nothing is written', async () => {
    const { repo, write } = setup({ entry: textA });
    expect(await repo.check()).toEqual({ kind: 'unchanged' });
    expect(write).not.toHaveBeenCalled();
  });

  it('US-006/AK-9: compares with the stored text, so a different formatting counts as new content', async () => {
    const { repo } = setup({
      entry: textA,
      remote: () => Promise.resolve({ ...fetchedA, text: JSON.stringify(small, null, 2) }),
    });
    expect((await repo.check()).kind).toBe('updated');
  });

  it('US-006/AK-8: a network abort or timeout is "offline"; the stored state stays untouched', async () => {
    for (const kind of ['network', 'timeout'] as const) {
      const error = new CatalogLoadError(kind);
      const { repo, store, write, clear } = setup({
        entry: textA,
        remote: () => Promise.reject(error),
      });
      expect(await repo.check()).toEqual({ kind: 'offline', error });
      expect(write).not.toHaveBeenCalled();
      expect(clear).not.toHaveBeenCalled();
      expect((await store.read())?.text).toBe(textA);
    }
  });

  it('US-006/AK-8: an HTTP error is "failed"; the stored state stays untouched', async () => {
    const error = new CatalogLoadError('http');
    const { repo, store, write } = setup({ entry: textA, remote: () => Promise.reject(error) });
    expect(await repo.check()).toEqual({ kind: 'failed', error });
    expect(write).not.toHaveBeenCalled();
    expect((await store.read())?.text).toBe(textA);
  });

  it('US-008/AK-6: a response cut off midway is "failed", no response at all is "offline"; the stored state stays', async () => {
    const cutOff = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(textB.slice(0, 20)));
        controller.error(new TypeError('network connection lost'));
      },
    });
    const cases = [
      { fetch: vi.fn().mockResolvedValue(new Response(cutOff)), expected: 'failed' },
      { fetch: vi.fn().mockRejectedValue(new TypeError('Load failed')), expected: 'offline' },
    ];
    for (const { fetch, expected } of cases) {
      vi.stubGlobal('fetch', fetch);
      const { store, write } = setup({ entry: textA });
      const remote = new HttpCatalogRepository('/c');
      const checking = new OfflineFirstCatalogRepository(remote, store, fixedNow);
      expect((await checking.check()).kind).toBe(expected);
      expect(write).not.toHaveBeenCalled();
      expect((await store.read())?.text).toBe(textA);
    }
  });

  it('US-001/AK-5 US-008/AK-6: a first start with a body cut off midway fails as "network" (connection message), nothing is saved', async () => {
    const cutOff = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(textA.slice(0, 20)));
        controller.error(new TypeError('network connection lost'));
      },
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(cutOff)));
    const { store, write } = setup({ entry: null });
    const repo = new OfflineFirstCatalogRepository(
      new HttpCatalogRepository('/c'),
      store,
      fixedNow,
    );
    await expect(repo.open()).rejects.toMatchObject({ kind: 'network' });
    expect(write).not.toHaveBeenCalled();
  });

  it('US-006/AK-8 US-015/AK-7: an invalid catalog never replaces the stored state', async () => {
    // The real fetchCatalog rejects with kind "format" before anything reaches the repository.
    const error = new CatalogLoadError('format', 'invalid-rule-ref-group');
    const { repo, store, write } = setup({ entry: textA, remote: () => Promise.reject(error) });
    expect(await repo.check()).toEqual({ kind: 'failed', error });
    expect(write).not.toHaveBeenCalled();
    expect((await store.read())?.text).toBe(textA);
  });

  it('US-006/AK-8: an unknown major version on the server is "failed" and keeps the stored state', async () => {
    const error = new CatalogLoadError('format', 'unknown major version');
    const { repo, write } = setup({ entry: textA, remote: () => Promise.reject(error) });
    expect((await repo.check()).kind).toBe('failed');
    expect(write).not.toHaveBeenCalled();
  });

  it('US-006/AK-8: an unexpected error is treated as "offline", not thrown', async () => {
    const { repo } = setup({ entry: textA, remote: () => Promise.reject(new Error('boom')) });
    const outcome = await repo.check();
    expect(outcome.kind).toBe('offline');
  });

  it('US-006/AK-8: a cancelled check rethrows the abort', async () => {
    const controller = new AbortController();
    const abort = new DOMException('aborted', 'AbortError');
    const { repo } = setup({
      entry: textA,
      remote: () => {
        controller.abort();
        return Promise.reject(abort);
      },
    });
    await expect(repo.check(controller.signal)).rejects.toBe(abort);
  });

  it('US-006/AK-10: if saving fails the new state is reported as "unsaved" (held for this session)', async () => {
    const store: SnapshotStore = {
      read: () => Promise.resolve(stored(textA)),
      write: () => Promise.resolve(false),
      clear: () => Promise.resolve(),
    };
    const repo = new OfflineFirstCatalogRepository(
      { fetchCatalog: () => Promise.resolve(fetchedB) },
      store,
    );
    const outcome = await repo.check();
    expect(outcome.kind).toBe('unsaved');
    expect(outcome.kind === 'unsaved' && outcome.snapshot.text).toBe(textB);
  });

  it('US-006/AK-7: the default clock is used for savedAt', async () => {
    const store = createMemoryCatalogStore(stored(textA));
    const repo = new OfflineFirstCatalogRepository(
      { fetchCatalog: () => Promise.resolve(fetchedB) },
      store,
    );
    await repo.check();
    expect(Number.isNaN(Date.parse((await store.read())!.savedAt))).toBe(false);
  });
});

describe('OfflineFirstCatalogRepository.open: slow store (NFR-10)', () => {
  const hanging = () => new Promise<never>(() => {});

  it('US-006/AK-5: a hanging write does not delay the network catalog', async () => {
    const write = vi.fn(hanging);
    const store: SnapshotStore = {
      read: () => Promise.resolve(null),
      write,
      clear: () => Promise.resolve(),
    };
    const repo = new OfflineFirstCatalogRepository(
      { fetchCatalog: () => Promise.resolve(fetchedA) },
      store,
    );
    await expect(repo.open()).resolves.toMatchObject({ origin: 'network', text: textA });
    await vi.waitFor(() => expect(write).toHaveBeenCalledOnce());
  });

  it('US-006/AK-5: a hanging clear does not delay the load error of a damaged state', async () => {
    const error = new CatalogLoadError('network');
    const clear = vi.fn(hanging);
    const store: SnapshotStore = {
      read: () => Promise.resolve(stored('{')),
      write: () => Promise.resolve(true),
      clear,
    };
    const repo = new OfflineFirstCatalogRepository(
      { fetchCatalog: () => Promise.reject(error) },
      store,
    );
    await expect(repo.open()).rejects.toBe(error);
    await vi.waitFor(() => expect(clear).toHaveBeenCalledOnce());
  });
});

describe('OfflineFirstCatalogRepository sign-in needed (US-020/T2)', () => {
  const authError = () => new CatalogLoadError('auth');

  it('US-020/AK-1: check() reports "auth" (not offline, not failed)', async () => {
    const error = authError();
    const { repo } = setup({ entry: textA, remote: () => Promise.reject(error) });
    await expect(repo.check()).resolves.toEqual({ kind: 'auth', error });
  });

  it('US-020/AK-3: check() with "auth" never writes or clears the stored state', async () => {
    const { repo, write, clear, store } = setup({
      entry: textA,
      remote: () => Promise.reject(authError()),
    });
    await repo.check();
    expect(write).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
    expect((await store.read())?.text).toBe(textA);
  });

  it('US-020/AK-3: with the real HTTP repository every sign-in answer ends in "auth" and saves nothing', async () => {
    const answers = [
      () => Object.defineProperty(new Response(null), 'type', { value: 'opaqueredirect' }),
      () => new Response('x', { status: 401 }),
      () => new Response('x', { status: 403 }),
      () => new Response(textA, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
    ];
    for (const make of answers) {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(make()));
      const store = createMemoryCatalogStore(stored(textA));
      const write = vi.spyOn(store, 'write');
      const repo = new OfflineFirstCatalogRepository(new HttpCatalogRepository('/c'), store);
      await expect(repo.check()).resolves.toMatchObject({ kind: 'auth' });
      expect(write).not.toHaveBeenCalled();
    }
  });

  it('US-020/AK-4: open() without a stored copy rethrows "auth"', async () => {
    const error = authError();
    const { repo, write } = setup({ remote: () => Promise.reject(error) });
    await expect(repo.open()).rejects.toBe(error);
    expect(write).not.toHaveBeenCalled();
  });

  it('US-020/AK-7: a connection failure and a timeout stay "offline"', async () => {
    for (const kind of ['network', 'timeout'] as const) {
      const { repo } = setup({
        entry: textA,
        remote: () => Promise.reject(new CatalogLoadError(kind)),
      });
      await expect(repo.check()).resolves.toMatchObject({ kind: 'offline' });
    }
  });
});
