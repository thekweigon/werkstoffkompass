// Persistent user preferences behind a port (ADR-0005). The only place that uses web storage (guard G1).

export interface PreferenceStore {
  get(key: string): string | null;
  /** Returns false (never throws) if the value could not be stored. */
  set(key: string, value: string): boolean;
}

export function createPreferenceStore(getStorage: () => Storage): PreferenceStore {
  return {
    get(key) {
      try {
        return getStorage().getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        getStorage().setItem(key, value);
        return true;
      } catch {
        return false;
      }
    },
  };
}

export const preferences: PreferenceStore = createPreferenceStore(() => window.localStorage);
