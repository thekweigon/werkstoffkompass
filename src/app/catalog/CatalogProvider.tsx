import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CatalogLoadError,
  HttpCatalogRepository,
  OfflineFirstCatalogRepository,
  isSyncingRepository,
  type CatalogRepository,
  type CatalogSnapshot,
  type CheckOutcome,
} from '../../catalog';
import { sortMaterials } from '../../domain/sort';
import { createIndexedDbCatalogStore, onOnline, onResume } from '../../platform';
import {
  CatalogContext,
  type CatalogContextValue,
  type CatalogState,
  type SyncState,
} from './CatalogContext';

/** Technical throttle for automatic checks (resume, online), not a business rule. */
export const AUTO_CHECK_INTERVAL_MS = 60_000;

let defaultRepository: CatalogRepository | undefined;
function getDefaultRepository(): CatalogRepository {
  defaultRepository ??= new OfflineFirstCatalogRepository(
    new HttpCatalogRepository(),
    createIndexedDbCatalogStore(),
  );
  return defaultRepository;
}

function toLoadError(cause: unknown): CatalogLoadError {
  return cause instanceof CatalogLoadError
    ? cause
    : new CatalogLoadError('network', 'Catalog load failed', { cause });
}

function readyState(snapshot: CatalogSnapshot): CatalogState {
  const { catalog } = snapshot;
  return {
    status: 'ready',
    catalog,
    sorted: sortMaterials(catalog.materials, catalog.groups),
    origin: snapshot.origin,
  };
}

/**
 * Loads the catalog once (and again only on retry), independent of route changes.
 * With an offline-capable repository (open/check): stored state first, then background checks.
 */
export function CatalogProvider({
  repository,
  children,
}: {
  repository?: CatalogRepository;
  children: ReactNode;
}) {
  const repo = repository ?? getDefaultRepository();
  const [state, setState] = useState<CatalogState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [sync, setSync] = useState<SyncState>({
    status: 'idle',
    offline: false,
    auth: false,
  });
  const [pending, setPending] = useState<CatalogSnapshot | null>(null);
  const [generation, setGeneration] = useState(0);

  const shownText = useRef<string | null>(null);
  const pendingRef = useRef<CatalogSnapshot | null>(null);
  const inFlight = useRef<Promise<CheckOutcome> | null>(null);
  const lastCheckAt = useRef(-Infinity);
  const sessionSignal = useRef<AbortSignal | null>(null);

  const runCheck = useCallback((): Promise<CheckOutcome> => {
    if (inFlight.current) return inFlight.current;
    if (!isSyncingRepository(repo)) return Promise.resolve({ kind: 'unchanged' });
    const signal = sessionSignal.current ?? undefined;
    lastCheckAt.current = Date.now();
    setSync((s) => ({
      status: 'checking',
      offline: s.offline,
      auth: s.auth,
      ...(s.error ? { error: s.error } : {}),
    }));
    const promise = repo
      .check(signal)
      .catch((cause: unknown): CheckOutcome => ({ kind: 'failed', error: toLoadError(cause) }))
      .then((outcome) => {
        if (signal?.aborted) return outcome;
        if (outcome.kind === 'updated' || outcome.kind === 'unsaved') {
          // A copy identical to what is shown is not news (e.g. store unavailable).
          // Then the server took a delivery back: the server state is authoritative.
          if (outcome.snapshot.text !== shownText.current) {
            pendingRef.current = outcome.snapshot;
            setPending(outcome.snapshot);
          } else {
            pendingRef.current = null;
            setPending(null);
          }
          setSync({ status: 'current', offline: false, auth: false });
        } else if (outcome.kind === 'unchanged') {
          setSync({ status: 'current', offline: false, auth: false });
        } else {
          setSync({
            status: outcome.kind,
            error: outcome.error,
            offline: outcome.kind === 'offline',
            auth: outcome.kind === 'auth',
          });
        }
        return outcome;
      })
      .finally(() => {
        if (inFlight.current === promise) inFlight.current = null;
      });
    inFlight.current = promise;
    return promise;
  }, [repo]);

  useEffect(() => {
    const controller = new AbortController();
    sessionSignal.current = controller.signal;
    const onLoaded = (snapshot: CatalogSnapshot) => {
      if (controller.signal.aborted) return;
      shownText.current = snapshot.text;
      setState(readyState(snapshot));
      // Only a start from the stored state needs a check; a fresh network copy is current.
      if (snapshot.origin === 'stored') void runCheck();
      else {
        lastCheckAt.current = Date.now();
        setSync({ status: 'idle', offline: false, auth: false });
      }
    };
    const onFailed = (cause: unknown) => {
      if (controller.signal.aborted) return;
      setState({ status: 'error', error: toLoadError(cause) });
    };
    if (isSyncingRepository(repo)) {
      repo.open(controller.signal).then(onLoaded, onFailed);
    } else {
      repo
        .load(controller.signal)
        .then((catalog) => onLoaded({ catalog, text: '', origin: 'network' }), onFailed);
    }
    return () => controller.abort();
  }, [repo, attempt, runCheck]);

  // Automatic checks on resume and 'online' (triggers only), at most once per 60 s.
  const ready = state.status === 'ready';
  useEffect(() => {
    if (!ready || !isSyncingRepository(repo)) return;
    const trigger = () => {
      if (inFlight.current) return;
      if (Date.now() - lastCheckAt.current < AUTO_CHECK_INTERVAL_MS) return;
      void runCheck();
    };
    const offResume = onResume(trigger);
    const offOnline = onOnline(trigger);
    return () => {
      offResume();
      offOnline();
    };
  }, [ready, repo, runCheck]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setSync({ status: 'idle', offline: false, auth: false });
    setPending(null);
    setGeneration(0);
    pendingRef.current = null;
    shownText.current = null;
    inFlight.current = null;
    setAttempt((n) => n + 1);
  }, []);

  const applyPending = useCallback(() => {
    const next = pendingRef.current;
    if (!next) return;
    pendingRef.current = null;
    shownText.current = next.text;
    setPending(null);
    setGeneration((n) => n + 1);
    setState(readyState({ ...next, origin: 'stored' }));
  }, []);

  const checkNow = useCallback(async (): Promise<CheckOutcome> => {
    const outcome = await runCheck();
    if (outcome.kind === 'unchanged' && pendingRef.current) {
      return { kind: 'updated', snapshot: pendingRef.current };
    }
    // The check delivered a copy that is not news (equal to the shown text, or the delivery was taken back):
    // nothing is pending, so the catalog is current (US-008/AK-5).
    if ((outcome.kind === 'updated' || outcome.kind === 'unsaved') && pendingRef.current === null) {
      return { kind: 'unchanged' };
    }
    return outcome;
  }, [runCheck]);

  const value = useMemo<CatalogContextValue>(
    () => ({ state, retry, sync, pending, generation, applyPending, checkNow }),
    [state, retry, sync, pending, generation, applyPending, checkNow],
  );
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}
