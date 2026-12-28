// Device/environment information behind a port (ADR-0005). The only place that reads navigator/display mode (guard G1).

export function getDeviceLanguages(): readonly string[] {
  try {
    const list = window.navigator.languages;
    if (list && list.length > 0) return [...list];
    const single = window.navigator.language;
    return single ? [single] : [];
  } catch {
    return [];
  }
}

/** True if launched from the home screen (iOS `navigator.standalone` or display-mode media query). */
export function isStandalone(): boolean {
  try {
    const nav = window.navigator as Navigator & { standalone?: boolean };
    if (nav.standalone === true) return true;
    return window.matchMedia('(display-mode: standalone)').matches;
  } catch {
    return false;
  }
}
