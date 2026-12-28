// The only place that touches the browser history (guard G7, ADR-0004).
import { useMemo, useSyncExternalStore } from 'react';
import { formatRoute, parseRoute, type Route } from './route';

type HistoryMarker = { wkDepth: number };

const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('hashchange', listener);
  window.addEventListener('popstate', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('hashchange', listener);
    window.removeEventListener('popstate', listener);
  };
}

function currentDepth(): number {
  const state: unknown = window.history.state;
  if (typeof state === 'object' && state !== null && 'wkDepth' in state) {
    const depth = (state as HistoryMarker).wkDepth;
    if (typeof depth === 'number') return depth;
  }
  return 0;
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => '',
  );
  return useMemo(() => parseRoute(hash), [hash]);
}

export function navigate(route: Route, opts: { replace?: boolean } = {}): void {
  const url = formatRoute(route);
  if (opts.replace) {
    window.history.replaceState({ wkDepth: currentDepth() } satisfies HistoryMarker, '', url);
  } else {
    window.history.pushState({ wkDepth: currentDepth() + 1 } satisfies HistoryMarker, '', url);
  }
  notify();
}

/** history.back() if an in-app entry exists, otherwise navigate to the fallback route. */
export function goBack(fallback: Route): void {
  if (currentDepth() > 0) {
    window.history.back();
  } else {
    navigate(fallback);
  }
}
