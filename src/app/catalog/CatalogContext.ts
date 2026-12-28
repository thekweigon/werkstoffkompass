import { createContext } from 'react';
import type { CatalogLoadError, CatalogOrigin, CatalogSnapshot, CheckOutcome } from '../../catalog';
import type { Catalog, Material } from '../../domain/catalog';

export type CatalogState =
  | { status: 'loading' }
  | { status: 'error'; error: CatalogLoadError }
  // "empty" = ready, sorted.length === 0
  | { status: 'ready'; catalog: Catalog; sorted: Material[]; origin: CatalogOrigin };

export type SyncStatus = 'idle' | 'checking' | 'current' | 'offline' | 'auth' | 'failed';

export interface SyncState {
  status: SyncStatus;
  error?: CatalogLoadError;
  offline: boolean;
  /** The last settled check found that a sign-in is needed (US-020); keeps its value while a check runs. */
  auth: boolean;
}

export interface CatalogContextValue {
  state: CatalogState;
  retry(): void;
  /**
   * Status of the background check; only for US-007/US-008 (never shown as an error, US-006/AK-8).
   * `offline`: the last settled check failed at the connection; it keeps its value while a check runs.
   */
  sync: SyncState;
  /** Newer valid state saved (or held) during this session; the shown catalog stays unchanged (US-006/AK-7). */
  pending: CatalogSnapshot | null;
  /** Counts the newer states shown by `applyPending` since the first catalog of the session (0 = none yet). */
  generation: number;
  /** Shows `pending` without reload (US-008/AK-3). */
  applyPending(): void;
  /** Manual check (US-008/AK-5); with `pending`, 'unchanged' is reported as 'updated'. */
  checkNow(): Promise<CheckOutcome>;
}

export const CatalogContext = createContext<CatalogContextValue | null>(null);
