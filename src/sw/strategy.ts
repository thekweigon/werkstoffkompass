// Pure decisions of the service worker (ADR-0009). Self-contained (guard G12).

export const CACHE_PREFIX = 'wk-app-';

export function cacheName(version: string): string {
  return `${CACHE_PREFIX}${version}`;
}

/** Caches of this app that do not belong to `version` (US-005/AK-4). Foreign caches are never touched. */
export function staleCaches(existing: readonly string[], version: string): string[] {
  const current = cacheName(version);
  return existing.filter((name) => name.startsWith(CACHE_PREFIX) && name !== current);
}

/** Query parameter marking a navigation to the sign-in flow (must match LOGIN_HREF in the app router, US-020). */
export const LOGIN_PARAM = 'login';
/** After this time a sign-in navigation falls back to the cached shell instead of waiting for the network. */
export const LOGIN_NAVIGATION_TIMEOUT_MS = 8000;

export type Handling = 'shell' | 'precached' | 'passthrough' | 'login';

/** Rejects after `ms` if `promise` has not settled; the underlying request is not aborted. */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

/**
 * Decides how a request is answered. Non-GET, foreign origin, outside the scope and everything
 * not listed (incl. data/**, sw.js and build-id.json, also for navigations) are not intercepted (US-005/AK-8).
 * Paths under `cdn-cgi/` are never answered from the cache. A navigation to the scope root with the `login` parameter is handled network-first ('login').
 * Hash and query are ignored; the worker must therefore look files up with `ignoreSearch`.
 */
export function classify(
  req: { url: string; method: string; mode: string },
  scope: string,
  files: readonly string[],
): Handling {
  if (req.method !== 'GET') return 'passthrough';
  let url: URL;
  let base: URL;
  try {
    url = new URL(req.url);
    base = new URL(scope);
  } catch {
    return 'passthrough';
  }
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return 'passthrough';
  const rel = url.pathname.slice(base.pathname.length);
  // The catalog, the worker script itself and the build id (ADR-0013, US-023) are never answered from the shell,
  // not even on navigation.
  if (rel === 'sw.js' || rel === 'build-id.json' || rel.startsWith('data/')) return 'passthrough';
  // Platform endpoints of the access protection (e.g. cdn-cgi/access/authorized, the way back from the login)
  // must reach the network, otherwise the session cookie is never set (US-020/AK-5, AK-6).
  if (rel === 'cdn-cgi' || rel.startsWith('cdn-cgi/')) return 'passthrough';
  // Sign-in navigation on the scope root goes to the network first (US-020/AK-5, AK-9).
  if (req.mode === 'navigate') {
    return rel === '' && url.searchParams.has(LOGIN_PARAM) ? 'login' : 'shell';
  }
  const listed = files.some((f) => {
    const target = new URL(f, base);
    return target.origin === url.origin && target.pathname === url.pathname;
  });
  return listed ? 'precached' : 'passthrough';
}
