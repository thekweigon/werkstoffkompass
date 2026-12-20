import { useEffect, useState } from 'react';

const HEADER_SELECTOR = '[data-slot="app-header"]';

export interface ScrollCompensationOptions {
  /** Injectable for tests; default `false`: the hook compensates in all browsers (`overflow-anchor: none`, index.css). */
  nativeAnchoring?: boolean;
}

/**
 * Keeps the visible part of the page still when the observed block changes its height above the viewport
 * (US-008/AK-2: a notice appears or goes away while the user has scrolled down).
 * Use the returned callback as `ref` of the block; the block may appear and disappear.
 *
 * WebKit's scroll anchoring is unreliable here (it reports support but does not anchor in the app), so the list
 * would jump by the height of the block. `overflow-anchor: none` (index.css) switches native anchoring off in all
 * browsers; the hook is the only compensation. Nothing is overlaid, the block stays in the page flow (US-008/AK-10).
 *
 * It compensates the actual shift of the block's bottom edge, not the height difference: when the page is
 * scrolled to its end and a block shrinks, the browser already lowers `scrollY` during layout; compensating the
 * height as well would make the view jump. "Above the visible area" means above the sticky header (if any).
 * Observing the size (instead of the render) also covers growth by language switch or text size.
 */
export function useScrollCompensation(
  options: ScrollCompensationOptions = {},
): (el: HTMLElement | null) => void {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const nativeAnchoring = options.nativeAnchoring ?? false;
  useEffect(() => {
    if (!el || nativeAnchoring || typeof ResizeObserver === 'undefined') return;
    let previousBottom = el.getBoundingClientRect().bottom;
    // Follow the block while the user scrolls, so that the next change is measured from the current position.
    const onScroll = () => {
      previousBottom = el.getBoundingClientRect().bottom;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const observer = new ResizeObserver(() => {
      const bottom = el.getBoundingClientRect().bottom;
      const shift = bottom - previousBottom;
      const boundary = document.querySelector(HEADER_SELECTOR)?.getBoundingClientRect().bottom ?? 0;
      const wasAbove = previousBottom <= boundary;
      previousBottom = bottom;
      if (shift === 0 || window.scrollY <= 0 || !wasAbove) return;
      // WebKit scrolls in whole pixels (a fractional shift such as 103.5 would end up 0.5 px short):
      // round to the nearest pixel, halves away from zero, so that the residual stays below one pixel.
      window.scrollBy(0, Math.sign(shift) * Math.round(Math.abs(shift)));
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [el, nativeAnchoring]);
  return setEl;
}
