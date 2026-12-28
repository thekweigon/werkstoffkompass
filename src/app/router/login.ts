// Touches the browser address (guard G7, ADR-0004): the sign-in link target and the marker cleanup.

/**
 * Target of the "sign in" link: the scope root with the marker `login`. It must match `LOGIN_PARAM` in
 * `src/sw/strategy.ts` (the worker answers such a navigation network-first, US-020/AK-5; proven by E2E).
 */
export const LOGIN_HREF = './?login';

/** Drops `?login` from the address after the start, so a later reload is served cache-first again. */
export function clearLoginMarker(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('login')) return;
  url.searchParams.delete('login');
  const query = url.searchParams.toString();
  window.history.replaceState(
    window.history.state,
    '',
    `${url.pathname}${query ? `?${query}` : ''}${url.hash}`,
  );
}
