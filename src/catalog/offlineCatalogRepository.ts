import type { Catalog } from '../domain/catalog';
import type { CatalogRepository } from './CatalogRepository';
import { CatalogLoadError } from './errors';
import type { FetchedCatalog } from './httpCatalogRepository';
import { parseCatalog } from './parseCatalog';

export type CatalogOrigin = 'stored' | 'network';

export interface CatalogSnapshot {
  catalog: Catalog;
  /** Raw response text; used for the content comparison (ADR-0009, option C2). */
  text: string;
  origin: CatalogOrigin;
}

export type CheckOutcome =
  | { kind: 'unchanged' } // server text === stored text (US-006/AK-9)
  | { kind: 'updated'; snapshot: CatalogSnapshot } // valid, different, saved (AK-7)
  | { kind: 'unsaved'; snapshot: CatalogSnapshot } // valid, different, store failed (AK-10)
  | { kind: 'offline'; error: CatalogLoadError } // network | timeout
  | { kind: 'auth'; error: CatalogLoadError } // redirect | 401 | 403 | text/html (US-020)
  | { kind: 'failed'; error: CatalogLoadError }; // http | format | incomplete response (AK-8)

/** Structural subset of the platform `CatalogStore` (src/catalog must not import src/platform, guard G4). */
export interface SnapshotStore {
  read(): Promise<{ text: string; savedAt: string } | null>;
  write(entry: { text: string; savedAt: string }): Promise<boolean>;
  clear(): Promise<void>;
}

export interface RemoteCatalog {
  fetchCatalog(signal?: AbortSignal): Promise<FetchedCatalog>;
}

/** Catalog repository with a persistent local copy (US-006, ADR-0009). */
export class OfflineFirstCatalogRepository implements CatalogRepository {
  constructor(
    private readonly remote: RemoteCatalog,
    private readonly store: SnapshotStore,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /**
   * Stored and valid: returned at once, without waiting for the network (AK-1, AK-6).
   * Corrupt or unknown major version: discarded (AK-11). Otherwise fetched and saved (AK-5, AK-10).
   */
  async open(signal?: AbortSignal): Promise<CatalogSnapshot> {
    const entry = await this.store.read();
    if (entry) {
      try {
        const catalog = parseCatalog(JSON.parse(entry.text));
        return { catalog, text: entry.text, origin: 'stored' };
      } catch {
        // Not awaited: the port never throws, and a hanging store must not delay the list (NFR-10).
        void this.store.clear().catch(() => undefined);
      }
    }
    const fetched = await this.remote.fetchCatalog(signal);
    // Not awaited (AK-5, NFR-10): the network copy is shown even if saving hangs or fails.
    void this.store
      .write({ text: fetched.text, savedAt: this.now().toISOString() })
      .catch(() => undefined);
    return { catalog: fetched.catalog, text: fetched.text, origin: 'network' };
  }

  async load(signal?: AbortSignal): Promise<Catalog> {
    return (await this.open(signal)).catalog;
  }

  /**
   * Background check (AK-7 to AK-9). Compares with the stored text and replaces it only with a
   * completely fetched, valid, different catalog (all or nothing, NFR-13). Never throws except on abort.
   */
  async check(signal?: AbortSignal): Promise<CheckOutcome> {
    let fetched: FetchedCatalog;
    try {
      fetched = await this.remote.fetchCatalog(signal);
    } catch (cause) {
      if (signal?.aborted) throw cause;
      const error =
        cause instanceof CatalogLoadError
          ? cause
          : new CatalogLoadError('network', 'Catalog check failed', { cause });
      if (error.kind === 'auth') return { kind: 'auth', error };
      return {
        // A response that arrived but was cut off (`incomplete`) is a failed update, not "no connection" (AK-6).
        kind:
          (error.kind === 'network' && !error.incomplete) || error.kind === 'timeout'
            ? 'offline'
            : 'failed',
        error,
      };
    }
    const stored = await this.store.read();
    if (stored && stored.text === fetched.text) return { kind: 'unchanged' };
    const snapshot: CatalogSnapshot = {
      catalog: fetched.catalog,
      text: fetched.text,
      origin: 'stored',
    };
    const saved = await this.store.write({
      text: fetched.text,
      savedAt: this.now().toISOString(),
    });
    return saved
      ? { kind: 'updated', snapshot }
      : { kind: 'unsaved', snapshot: { ...snapshot, origin: 'network' } };
  }
}

/** Type guard: does the repository support the offline behaviour (open/check)? */
export function isSyncingRepository(
  repository: CatalogRepository,
): repository is CatalogRepository & Pick<OfflineFirstCatalogRepository, 'open' | 'check'> {
  const r = repository as Partial<OfflineFirstCatalogRepository>;
  return typeof r.open === 'function' && typeof r.check === 'function';
}
