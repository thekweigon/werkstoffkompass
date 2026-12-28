import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createIndexedDbCatalogStore, type CatalogStore } from '../platform';
import invalidRule from '../test/fixtures/invalid-rule-ref-group.json';
import small from '../test/fixtures/small.catalog.json';
import { HttpCatalogRepository } from './httpCatalogRepository';
import { OfflineFirstCatalogRepository } from './offlineCatalogRepository';

// Cross-layer: real HTTP repository + offline-first repository + real IndexedDB store (fake).
const textA = JSON.stringify(small);
const SAVED = '2026-12-10T08:00:00.000Z';

let store: CatalogStore;
let repo: OfflineFirstCatalogRepository;

beforeEach(async () => {
  const factory = new IDBFactory();
  store = createIndexedDbCatalogStore({ factory: () => factory });
  await store.write({ text: textA, savedAt: SAVED });
  repo = new OfflineFirstCatalogRepository(new HttpCatalogRepository('/c'), store);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('all or nothing across layers', () => {
  it('US-006/AK-8 US-015/AK-7: an invalid catalog from the network leaves the stored state unchanged', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(invalidRule))));
    const outcome = await repo.check();
    expect(outcome.kind).toBe('failed');
    expect(await store.read()).toEqual({ text: textA, savedAt: SAVED });
  });

  it('US-006/AK-8 US-015/AK-7 US-008/AK-6: a body cut off midway leaves the stored state unchanged', async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(textA.slice(0, 40)));
        controller.error(new TypeError('network connection lost'));
      },
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body)));
    const outcome = await repo.check();
    // The response arrived but was cut off: "failed" (US-008/AK-6).
    expect(outcome.kind).toBe('failed');
    expect(await store.read()).toEqual({ text: textA, savedAt: SAVED });
  });

  it('US-006/AK-7: a valid different catalog replaces the stored state completely', async () => {
    const textB = JSON.stringify({ ...small, materials: small.materials.slice(1) });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(textB)));
    expect((await repo.check()).kind).toBe('updated');
    expect((await store.read())?.text).toBe(textB);
  });
});
