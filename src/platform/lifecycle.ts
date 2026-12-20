// App lifecycle triggers (ADR-0009, ADR-0005). Only triggers for a catalog check, never the decision
// about "offline" (the browser online flag is not used, guard G13).

/** Calls `cb` when the page becomes visible again. Returns an unsubscribe function. */
export function onResume(cb: () => void): () => void {
  if (typeof document === 'undefined') return () => undefined;
  const handler = () => {
    if (document.visibilityState === 'visible') cb();
  };
  document.addEventListener('visibilitychange', handler);
  return () => document.removeEventListener('visibilitychange', handler);
}

/** Calls `cb` on the window 'online' event (trigger only). Returns an unsubscribe function. */
export function onOnline(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  window.addEventListener('online', cb);
  return () => window.removeEventListener('online', cb);
}
