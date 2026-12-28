import { useEffect, useRef, useState } from 'react';
import { useCatalog } from '../../app/catalog';
import type { SyncStatus } from '../../app/catalog/CatalogContext';

export type CheckResult = 'checking' | 'current' | 'updated' | 'offline' | 'auth' | 'failed';

interface Shown {
  kind: CheckResult;
  /** False when another region announces the same news (the catalog notice), so it is said once. */
  announce: boolean;
}

/** Whether a manual result still matches a settled sync status; `idle` and `checking` say nothing. */
function describesSync(kind: CheckResult, status: SyncStatus): boolean {
  if (status === 'idle' || status === 'checking') return true;
  if (status === 'offline') return kind === 'offline';
  if (status === 'auth') return kind === 'auth';
  if (status === 'failed') return kind === 'failed';
  return kind === 'current' || kind === 'updated';
}

/**
 * State of the manual check (US-008/AK-5, AK-6): the result shown next to the button.
 * One announcement per trigger: the offline hint of the status line is silent only while it would be said twice
 * (`silent`: a check is running, or the shown result is "offline" and the status is offline); a newly arrived catalog is announced by the notice, so its result text stays quiet then.
 * A result is dropped when it no longer describes the state: the shown catalog changed, a pending
 * catalog was applied, a pending catalog appeared after "current", or a later automatic check settled
 * differently (US-007/AK-7: the live state wins over an old result).
 */
export function useManualCheck() {
  const { state, pending, sync, checkNow } = useCatalog();
  const catalog = state.status === 'ready' ? state.catalog : null;
  const [shown, setShown] = useState<Shown | null>(null);
  const [seenCatalog, setSeenCatalog] = useState(catalog);
  const [seenSync, setSeenSync] = useState(sync.status);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Adjusting state while rendering (no extra commit with stale text).
  if (seenSync !== sync.status) {
    setSeenSync(sync.status);
    if (shown && shown.kind !== 'checking' && !describesSync(shown.kind, sync.status))
      setShown(null);
  }
  if (seenCatalog !== catalog) {
    setSeenCatalog(catalog);
    if (shown) setShown(null);
  } else if (
    shown &&
    ((shown.kind === 'updated' && pending === null) ||
      (shown.kind === 'current' && pending !== null))
  ) {
    setShown(null);
  }

  const run = async () => {
    if (shown?.kind === 'checking') return;
    const hadPending = pending !== null;
    setShown({ kind: 'checking', announce: true });
    let next: Shown;
    try {
      const outcome = await checkNow();
      const kind: CheckResult =
        outcome.kind === 'unchanged'
          ? 'current'
          : outcome.kind === 'updated' || outcome.kind === 'unsaved'
            ? 'updated'
            : outcome.kind;
      // A first-time pending catalog is announced by the notice; an already known one is not, so say it here.
      next = { kind, announce: kind !== 'updated' || hadPending };
    } catch {
      next = { kind: 'failed', announce: true };
    }
    if (alive.current) setShown(next);
  };

  return {
    result: shown?.kind ?? null,
    announce: shown?.announce ?? true,
    /** The status line hint would be announced twice (progress, or an "offline" result): keep it silent. */
    silent:
      shown?.kind === 'checking' ||
      ((shown?.kind === 'offline' || shown?.kind === 'auth') && sync.status === shown.kind),
    run,
  };
}
