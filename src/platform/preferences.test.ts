import { describe, expect, it } from 'vitest';
import { createPreferenceStore, preferences } from './preferences';

// Task US-001/T1; prepares US-004/AK-8 (storage unavailable must not break the app).
describe('preferences (US-001/T1, US-004/AK-8)', () => {
  it('stores and reads a value', () => {
    window.localStorage.clear();
    expect(preferences.get('lang')).toBeNull();
    expect(preferences.set('lang', 'fr')).toBe(true);
    expect(preferences.get('lang')).toBe('fr');
  });

  it('returns false and does not throw when storage is blocked or full', () => {
    const blocked = createPreferenceStore(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(blocked.set('lang', 'fr')).toBe(false);
    expect(blocked.get('lang')).toBeNull();

    const full = createPreferenceStore(
      () =>
        ({
          getItem: () => null,
          setItem: () => {
            throw new DOMException('quota', 'QuotaExceededError');
          },
        }) as unknown as Storage,
    );
    expect(full.set('lang', 'fr')).toBe(false);
  });
});
