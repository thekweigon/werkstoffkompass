import { IDBFactory } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createIndexedDbCatalogStore,
  createMemoryCatalogStore,
  DB_NAME,
  ENTRY_KEY,
  STORE_NAME,
  type StoredCatalog,
} from './catalogStore';

const entry = (text: string): StoredCatalog => ({ text, savedAt: '2026-12-10T10:00:00.000Z' });

/** Opens the database directly to put arbitrary raw values into the store (tests only). */
function putRaw(factory: IDBFactory, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const open = factory.open(DB_NAME, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE_NAME);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, ENTRY_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
    };
  });
}

/** A factory whose database opens fine but whose transactions fail the way a full disk would. */
function failingTransactionFactory(event: 'onerror' | 'onabort' | 'throw'): IDBFactory {
  return {
    open() {
      const request = {} as IDBOpenDBRequest;
      const db = {
        objectStoreNames: { contains: () => true },
        close: () => undefined,
        transaction() {
          if (event === 'throw') throw new DOMException('quota', 'QuotaExceededError');
          const tx = {
            objectStore: () => ({ get: () => ({}), put: () => ({}), delete: () => ({}) }),
          } as unknown as IDBTransaction;
          queueMicrotask(() => (tx as unknown as Record<string, () => void>)[event]?.());
          return tx;
        },
      };
      Object.defineProperty(request, 'result', { get: () => db });
      queueMicrotask(() => request.onsuccess?.(new Event('success')));
      return request;
    },
  } as unknown as IDBFactory;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('createIndexedDbCatalogStore', () => {
  it('US-006/AK-1: reads back exactly what was written (stored state survives a new store instance)', async () => {
    const factory = new IDBFactory();
    const first = createIndexedDbCatalogStore({ factory: () => factory });
    expect(await first.read()).toBeNull();
    expect(await first.write(entry('{"a":1}'))).toBe(true);

    const second = createIndexedDbCatalogStore({ factory: () => factory });
    expect(await second.read()).toEqual(entry('{"a":1}'));
  });

  it('US-006/AK-8: write replaces the entry in one piece; a later write wins completely', async () => {
    const factory = new IDBFactory();
    const store = createIndexedDbCatalogStore({ factory: () => factory });
    await store.write(entry('old'));
    await store.write(entry('new'));
    expect(await store.read()).toEqual(entry('new'));
  });

  it('US-006/AK-8: a failed or aborted transaction returns false and leaves the stored entry intact', async () => {
    const factory = new IDBFactory();
    await createIndexedDbCatalogStore({ factory: () => factory }).write(entry('kept'));

    for (const event of ['onerror', 'onabort', 'throw'] as const) {
      const broken = createIndexedDbCatalogStore({
        factory: () => failingTransactionFactory(event),
      });
      expect(await broken.write(entry('lost'))).toBe(false);
      expect(await broken.read()).toBeNull();
      await expect(broken.clear()).resolves.toBeUndefined();
    }
    expect(await createIndexedDbCatalogStore({ factory: () => factory }).read()).toEqual(
      entry('kept'),
    );
  });

  it('US-006/AK-11: clear removes the entry', async () => {
    const factory = new IDBFactory();
    const store = createIndexedDbCatalogStore({ factory: () => factory });
    await store.write(entry('x'));
    await store.clear();
    expect(await store.read()).toBeNull();
  });

  it('US-006/AK-11: a foreign or damaged value in the store reads as "nothing stored"', async () => {
    for (const raw of ['plain string', 42, { text: 1, savedAt: 'x' }, null]) {
      const factory = new IDBFactory();
      await putRaw(factory, raw);
      const store = createIndexedDbCatalogStore({ factory: () => factory });
      expect(await store.read()).toBeNull();
    }
  });

  it('US-006/AK-10: without IndexedDB read is null and write is false, nothing throws', async () => {
    const store = createIndexedDbCatalogStore({ factory: () => undefined });
    expect(await store.read()).toBeNull();
    expect(await store.write(entry('x'))).toBe(false);
    await expect(store.clear()).resolves.toBeUndefined();
  });

  it('US-006/AK-10: the default factory reports "no store" when the global indexedDB is missing', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = createIndexedDbCatalogStore();
    expect(await store.read()).toBeNull();
  });

  it('US-006/AK-10: indexedDB.open that throws or fails means "no store"', async () => {
    const throwing = {
      open: () => {
        throw new DOMException('denied', 'SecurityError');
      },
    } as unknown as IDBFactory;
    const failing = {
      open() {
        const request = {} as IDBOpenDBRequest;
        queueMicrotask(() => request.onerror?.(new Event('error')));
        return request;
      },
    } as unknown as IDBFactory;
    const blocked = {
      open() {
        const request = {} as IDBOpenDBRequest;
        queueMicrotask(() => request.onblocked?.(new Event('blocked') as IDBVersionChangeEvent));
        return request;
      },
    } as unknown as IDBFactory;
    for (const factory of [throwing, failing, blocked]) {
      const store = createIndexedDbCatalogStore({ factory: () => factory });
      expect(await store.read()).toBeNull();
      expect(await store.write(entry('x'))).toBe(false);
    }
  });

  it('US-006/AK-10: a hanging open yields null after the 1 s limit, not earlier', async () => {
    vi.useFakeTimers();
    const hanging = { open: () => ({}) as IDBOpenDBRequest } as unknown as IDBFactory;
    const store = createIndexedDbCatalogStore({ factory: () => hanging });
    let result: unknown = 'pending';
    void store.read().then((r) => (result = r));
    await vi.advanceTimersByTimeAsync(999);
    expect(result).toBe('pending');
    await vi.advanceTimersByTimeAsync(1);
    expect(result).toBeNull();
  });

  it('US-006/AK-10: a hanging open makes write return false; a late success closes the database', async () => {
    vi.useFakeTimers();
    const close = vi.fn();
    const request = {} as IDBOpenDBRequest;
    Object.defineProperty(request, 'result', { get: () => ({ close }) });
    const factory = { open: () => request } as unknown as IDBFactory;
    const store = createIndexedDbCatalogStore({ factory: () => factory, openTimeoutMs: 100 });
    const written = store.write(entry('x'));
    await vi.advanceTimersByTimeAsync(100);
    expect(await written).toBe(false);
    request.onsuccess?.(new Event('success'));
    expect(close).toHaveBeenCalledOnce();
  });

  it('US-006/AK-10: a hanging transaction ends after the write limit', async () => {
    vi.useFakeTimers();
    const db = {
      close: () => undefined,
      objectStoreNames: { contains: () => true },
      transaction: () => ({ objectStore: () => ({ put: () => ({}) }) }),
    };
    const request = {} as IDBOpenDBRequest;
    Object.defineProperty(request, 'result', { get: () => db });
    const factory = {
      open() {
        queueMicrotask(() => request.onsuccess?.(new Event('success')));
        return request;
      },
    } as unknown as IDBFactory;
    const store = createIndexedDbCatalogStore({ factory: () => factory, writeTimeoutMs: 200 });
    const written = store.write(entry('x'));
    await vi.advanceTimersByTimeAsync(1200);
    expect(await written).toBe(false);
  });

  it('US-006/AK-7: asks the browser once for persistent storage after the first successful write', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    vi.stubGlobal('navigator', { storage: { persist } });
    const factory = new IDBFactory();
    const store = createIndexedDbCatalogStore({ factory: () => factory });
    await store.write(entry('a'));
    await store.write(entry('b'));
    expect(persist).toHaveBeenCalledOnce();
  });

  it('US-006/AK-10: a missing or failing storage.persist does not matter', async () => {
    const factory = new IDBFactory();
    vi.stubGlobal('navigator', { storage: { persist: () => Promise.reject(new Error('no')) } });
    expect(await createIndexedDbCatalogStore({ factory: () => factory }).write(entry('a'))).toBe(
      true,
    );
    vi.stubGlobal('navigator', {
      storage: {
        persist: () => {
          throw new Error('sync');
        },
      },
    });
    expect(await createIndexedDbCatalogStore({ factory: () => factory }).write(entry('b'))).toBe(
      true,
    );
    vi.stubGlobal('navigator', {});
    expect(await createIndexedDbCatalogStore({ factory: () => factory }).write(entry('c'))).toBe(
      true,
    );
  });
});

describe('createMemoryCatalogStore', () => {
  it('US-006/AK-1: stores, returns copies and clears', async () => {
    const store = createMemoryCatalogStore();
    expect(await store.read()).toBeNull();
    expect(await store.write(entry('x'))).toBe(true);
    const first = await store.read();
    expect(first).toEqual(entry('x'));
    first!.text = 'changed';
    expect(await store.read()).toEqual(entry('x'));
    await store.clear();
    expect(await store.read()).toBeNull();
  });

  it('US-006/AK-1: can start with a stored entry', async () => {
    expect(await createMemoryCatalogStore(entry('seed')).read()).toEqual(entry('seed'));
  });
});
