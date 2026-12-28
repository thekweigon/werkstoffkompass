import { afterEach, describe, expect, it, vi } from 'vitest';
import { getDeviceLanguages, isStandalone } from './environment';

// Task US-001/T1; prepares US-004/AK-1 (device language) and the home-screen launch.
describe('environment (US-001/T1)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('returns the preferred languages in order', () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['fr-CH', 'de']);
    expect(getDeviceLanguages()).toEqual(['fr-CH', 'de']);
  });

  it('falls back to navigator.language, then to an empty list', () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue([]);
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('en-US');
    expect(getDeviceLanguages()).toEqual(['en-US']);
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('');
    expect(getDeviceLanguages()).toEqual([]);
  });

  it('detects standalone via media query and iOS flag', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true })),
    );
    expect(isStandalone()).toBe(true);
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false })),
    );
    expect(isStandalone()).toBe(false);
    Object.defineProperty(window.navigator, 'standalone', { value: true, configurable: true });
    expect(isStandalone()).toBe(true);
    Reflect.deleteProperty(window.navigator, 'standalone');
  });

  it('returns false when matchMedia is unavailable', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(isStandalone()).toBe(false);
  });
});
