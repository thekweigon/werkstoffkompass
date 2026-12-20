import { createElement, Fragment, useLayoutEffect, type ReactNode } from 'react';

// Scroll positions live in module state (ADR-0004): they survive route changes, not a page reload.
const positions = new Map<string, number>();

/** Test helper: forgets all saved positions. */
export function resetScrollPositions(): void {
  positions.clear();
}

/**
 * Takes over scroll restoration from the browser: with 'auto', WebKit restores (and clamps) the position on
 * popstate on its own and races with ScrollRestorer.
 */
export function useManualScrollRestoration(): void {
  useLayoutEffect(() => {
    if (!('scrollRestoration' in window.history)) return;
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);
}

/** How long a restore keeps re-applying the position while the document may still grow (fonts, late layout). */
const RESTORE_WINDOW_MS = 1500;
const USER_INPUT_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'focusin'] as const;

/**
 * Saves the window scroll position under `id` while mounted and restores it on mount,
 * so returning to the overview shows the same scroll position (US-003/AK-4).
 *
 * The restore is not a single attempt: the browser clamps scrollTo() to the current document height, and in
 * WebKit the document can still be shorter than the target when the first attempt runs. The position is
 * therefore re-applied on every document size change (ResizeObserver) and every frame within a bounded window,
 * and the restore ends as soon as the target is reached or the user scrolls, focuses or interacts. While it is
 * active, scroll events do not overwrite the saved position (they may stem from clamping, not from the user).
 */
export function ScrollRestorer({ id, children }: { id: string; children: ReactNode }) {
  useManualScrollRestoration();

  // Layout effect on purpose: its cleanup runs synchronously on unmount. A passive cleanup may run after the
  // browser clamped the scroll position to the shorter detail view and fired a scroll event, which would
  // overwrite the saved position with the clamped one.
  useLayoutEffect(() => {
    const target = positions.get(id) ?? 0;
    // Only a target below the fold needs the loop; it ends once the target is reached.
    let restoring = target > 0;
    let frame = 0;
    let observer: ResizeObserver | undefined;
    const deadline = performance.now() + RESTORE_WINDOW_MS;

    const stop = () => {
      if (!restoring) return;
      restoring = false;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      USER_INPUT_EVENTS.forEach((name) => window.removeEventListener(name, stop));
    };
    const apply = () => {
      if (!restoring) return;
      if (Math.abs(window.scrollY - target) > 1) window.scrollTo(0, target);
      if (Math.abs(window.scrollY - target) <= 1) stop();
    };
    const tick = () => {
      if (!restoring) return;
      apply();
      if (!restoring) return;
      if (performance.now() >= deadline) stop();
      else frame = requestAnimationFrame(tick);
    };

    if (restoring) {
      USER_INPUT_EVENTS.forEach((name) => window.addEventListener(name, stop, { passive: true }));
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(apply);
        observer.observe(document.documentElement);
        observer.observe(document.body);
      }
      frame = requestAnimationFrame(tick);
      apply();
    } else if (Math.abs(window.scrollY - target) > 1) {
      // Back at the top: with manual restoration the window would keep the (clamped) detail scroll position.
      window.scrollTo(0, 0);
    }

    const onScroll = () => {
      if (!restoring) positions.set(id, window.scrollY);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      // Scroll events are dispatched with the next rendering update (WebKit), so a quick navigation right after
      // a scroll would lose the latest position. This relies on React running layout-effect cleanups before it
      // removes the host nodes of the unmounted subtree. Read it synchronously here; the DOM is still unchanged at this
      // point, so the value is not yet clamped by the shorter detail view. Skipped while a restore is pending.
      if (!restoring) positions.set(id, window.scrollY);
      stop();
    };
  }, [id]);

  return createElement(Fragment, null, children);
}
