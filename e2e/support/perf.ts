// Shared limits for browser-side timing checks in E2E tests.
// The binding performance measurement (e.g. US-010/AK-9) lives in the unit perf test
// src/domain/filter.perf.test.ts (median, 60 materials). E2E timing only guards the
// end-to-end path (change event -> painted frame) and must not depend on wall-clock
// round trips through Playwright, which fluctuate under parallel load.

/**
 * Smoke-guard budget for the median of the in-browser filter update (change event until painted frame).
 * The AK limit of 100 ms is verified by the unit perf test; in emulated WebKit under parallel load the
 * paint alone takes 60-100 ms, so this E2E limit only catches gross regressions (reload, blocking work).
 */
export const FILTER_UPDATE_BUDGET_MS = 250;
/** Alternating filter changes (odd: the last one leaves the filter set). The first run is a discarded warm-up. */
export const FILTER_UPDATE_RUNS = 9;

export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
