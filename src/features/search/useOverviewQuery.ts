import { useCallback, useEffect } from 'react';
import { useCatalog } from '../../app/catalog';
import { availableElements, availableGroups, availableSystems } from '../../domain/filter';
import { navigate, useRoute, type OverviewQuery } from '../../app/router';

const EMPTY: OverviewQuery = {};

/** Search and filter state lives in the address (ADR-0004); input replaces the history entry. */
export function useOverviewQuery() {
  const route = useRoute();
  const query = route.name === 'overview' ? route.query : EMPTY;
  const { state, generation } = useCatalog();
  const catalog = state.status === 'ready' ? state.catalog : null;

  // After a newer catalog was applied (US-008/AK-3), filter values it no longer offers are removed from
  // the address; the search term stays. The provider's generation (not a ref of this hook) tells that a newer
  // catalog was shown, so this also holds when it was applied in another view (e.g. the detail view) and the
  // overview mounts afterwards. The first catalog of a session (generation 0) leaves the address alone (US-002/AK-11).
  useEffect(() => {
    if (!catalog || generation === 0 || route.name !== 'overview') return;
    const offered = {
      group: availableGroups(catalog),
      element: availableElements(catalog),
      system: availableSystems(catalog),
    };
    const next: OverviewQuery = { ...route.query };
    let changed = false;
    for (const key of ['group', 'element', 'system'] as const) {
      const value = next[key];
      if (value !== undefined && !offered[key].includes(value)) {
        delete next[key];
        changed = true;
      }
    }
    if (changed) navigate({ name: 'overview', query: next }, { replace: true });
  }, [catalog, generation, route]);

  const update = useCallback(
    (patch: OverviewQuery) => {
      const next: OverviewQuery = { ...query, ...patch };
      for (const key of ['q', 'group', 'element', 'system'] as const) {
        if (!next[key]) delete next[key];
      }
      navigate({ name: 'overview', query: next }, { replace: true });
    },
    [query],
  );

  const setTerm = useCallback((q: string) => update({ q }), [update]);
  const setGroup = useCallback((group: string) => update({ group }), [update]);
  const setElement = useCallback((element: string) => update({ element }), [update]);
  const setSystem = useCallback((system: string) => update({ system }), [update]);
  const reset = useCallback(() => {
    navigate({ name: 'overview', query: {} }, { replace: true });
  }, []);

  return { query, setTerm, setGroup, setElement, setSystem, reset };
}
