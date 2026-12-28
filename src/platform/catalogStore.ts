// Catalog store port (ADR-0009, ADR-0005): the only place that uses IndexedDB (guard G1).
// Never throws: a locked, full, missing or hanging store means "no store" (US-006/AK-10).

/** Raw response text of a validated catalog and the time it was saved (ISO 8601). */
export interface StoredCatalog {
  text: string;
  savedAt: string;
}

export interface CatalogStore {
  /** null: nothing stored or store unavailable; never throws. */
  read(): Promise<StoredCatalog | null>;
  /**
   * One readwrite transaction; true only after the transaction completed.
   * After the write time limit the transaction may still complete: `false` ("unsaved") can then
   * be too pessimistic. Atomicity is kept either way (the stored state is old or new, never mixed).
   */
  write(entry: StoredCatalog): Promise<boolean>;
  /** Never throws. */
  clear(): Promise<void>;
}

export interface IndexedDbStoreOptions {
  /** Limit for opening and reading (known hanging IndexedDB in Safari); default 1000 ms. */
  openTimeoutMs?: number;
  /** Limit for a write or clear transaction after opening; default 5000 ms. */
  writeTimeoutMs?: number;
  /** Test hook; defaults to the global `indexedDB`. */
  factory?: () => IDBFactory | undefined;
}

export const DB_NAME = 'werkstoffkompass';
export const STORE_NAME = 'catalog';
export const ENTRY_KEY = 'current';

const DEFAULT_OPEN_TIMEOUT_MS = 1000;
const DEFAULT_WRITE_TIMEOUT_MS = 5000;

function isStoredCatalog(value: unknown): value is StoredCatalog {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.text === 'string' && typeof v.savedAt === 'string';
}

function withTimeout<T>(work: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

export function createIndexedDbCatalogStore(options: IndexedDbStoreOptions = {}): CatalogStore {
  const openTimeoutMs = options.openTimeoutMs ?? DEFAULT_OPEN_TIMEOUT_MS;
  const writeTimeoutMs = options.writeTimeoutMs ?? DEFAULT_WRITE_TIMEOUT_MS;
  const getFactory =
    options.factory ?? (() => (typeof indexedDB === 'undefined' ? undefined : indexedDB));
  let persistRequested = false;

  /** Opens the database; resolves null on any problem. A late success after the timeout is closed again. */
  function openDb(): Promise<IDBDatabase | null> {
    return new Promise((resolve) => {
      let settled = false;
      const finish = (db: IDBDatabase | null) => {
        if (settled) {
          db?.close();
          return;
        }
        settled = true;
        clearTimeout(timer);
        resolve(db);
      };
      const timer = setTimeout(() => finish(null), openTimeoutMs);
      try {
        const factory = getFactory();
        if (!factory) return finish(null);
        const request = factory.open(DB_NAME, 1);
        request.onupgradeneeded = () => {
          if (!request.result.objectStoreNames.contains(STORE_NAME)) {
            request.result.createObjectStore(STORE_NAME);
          }
        };
        request.onsuccess = () => finish(request.result);
        request.onerror = () => finish(null);
        request.onblocked = () => finish(null);
      } catch {
        finish(null);
      }
    });
  }

  /** Runs one transaction; resolves with `onDone()` after "complete", or `fallback` on error/abort. */
  function transact<T>(
    db: IDBDatabase,
    mode: IDBTransactionMode,
    run: (store: IDBObjectStore) => IDBRequest,
    onDone: (request: IDBRequest) => T,
    fallback: T,
  ): Promise<T> {
    return new Promise<T>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, mode);
        const request = run(tx.objectStore(STORE_NAME));
        tx.oncomplete = () => resolve(onDone(request));
        tx.onerror = () => resolve(fallback);
        tx.onabort = () => resolve(fallback);
      } catch {
        resolve(fallback);
      }
    });
  }

  async function read(): Promise<StoredCatalog | null> {
    const work = (async () => {
      const db = await openDb();
      if (!db) return null;
      try {
        return await transact<StoredCatalog | null>(
          db,
          'readonly',
          (store) => store.get(ENTRY_KEY),
          (request) => (isStoredCatalog(request.result) ? request.result : null),
          null,
        );
      } finally {
        db.close();
      }
    })();
    return withTimeout(work, openTimeoutMs, null);
  }

  async function write(entry: StoredCatalog): Promise<boolean> {
    const work = (async () => {
      const db = await openDb();
      if (!db) return false;
      try {
        return await transact(
          db,
          'readwrite',
          (store) => store.put({ text: entry.text, savedAt: entry.savedAt }, ENTRY_KEY),
          () => true,
          false,
        );
      } finally {
        db.close();
      }
    })();
    const ok = await withTimeout(work, openTimeoutMs + writeTimeoutMs, false);
    if (ok && !persistRequested) {
      persistRequested = true;
      try {
        // Best effort, result ignored; iOS gives no guarantee against eviction.
        void navigator.storage?.persist?.()?.catch(() => undefined);
      } catch {
        // ignore
      }
    }
    return ok;
  }

  async function clear(): Promise<void> {
    const work = (async () => {
      const db = await openDb();
      if (!db) return;
      try {
        await transact<void>(
          db,
          'readwrite',
          (store) => store.delete(ENTRY_KEY),
          () => undefined,
          undefined,
        );
      } finally {
        db.close();
      }
    })();
    await withTimeout(work, openTimeoutMs + writeTimeoutMs, undefined);
  }

  return { read, write, clear };
}

/** In-memory store for tests and as a fallback when IndexedDB is missing. */
export function createMemoryCatalogStore(initial: StoredCatalog | null = null): CatalogStore {
  let entry = initial;
  return {
    read: () => Promise.resolve(entry ? { ...entry } : null),
    write: (next) => {
      entry = { ...next };
      return Promise.resolve(true);
    },
    clear: () => {
      entry = null;
      return Promise.resolve();
    },
  };
}
