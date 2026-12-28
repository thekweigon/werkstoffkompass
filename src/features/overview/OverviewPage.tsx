import { useMemo, useRef } from 'react';
import { useCatalog, type CatalogState } from '../../app/catalog';
import {
  applyQuery,
  availableElements,
  availableGroups,
  availableSystems,
} from '../../domain/filter';
import { useI18n } from '../../i18n';
import { ElementFilter } from '../search/ElementFilter';
import { GroupFilter } from '../search/GroupFilter';
import { NoResults } from '../search/NoResults';
import { ResultCount } from '../search/ResultCount';
import { SearchBar } from '../search/SearchBar';
import { SystemFilter } from '../search/SystemFilter';
import { useOverviewQuery } from '../search/useOverviewQuery';
import { CatalogStatusView } from '../status/CatalogStatusView';
import { OverviewStatus } from '../status/OverviewStatus';
import { MaterialList } from './MaterialList';

const HEADING_ID = 'overview-heading';

type ReadyState = Extract<CatalogState, { status: 'ready' }>;

function SearchAndList({ state }: { state: ReadyState }) {
  const { query, setTerm, setGroup, setElement, setSystem, reset } = useOverviewQuery();
  const { catalog, sorted } = state;
  const groups = useMemo(() => availableGroups(catalog), [catalog]);
  const elements = useMemo(() => availableElements(catalog), [catalog]);
  const systems = useMemo(() => availableSystems(catalog), [catalog]);

  // Values from the address that the catalog does not offer are ignored (US-002/AK-11).
  const group = query.group !== undefined && groups.includes(query.group) ? query.group : '';
  const element =
    query.element !== undefined && elements.includes(query.element) ? query.element : '';
  const system = query.system !== undefined && systems.includes(query.system) ? query.system : '';
  const term = query.q ?? '';

  const results = useMemo(
    () => applyQuery(sorted, { term, group, element, system }),
    [sorted, term, group, element, system],
  );

  return (
    <>
      <div className="mb-3 flex flex-col gap-3">
        <SearchBar value={term} onChange={setTerm} />
        <GroupFilter groups={groups} value={group} onChange={setGroup} />
        <ElementFilter elements={elements} value={element} onChange={setElement} />
        {systems.length > 0 && (
          <SystemFilter systems={systems} value={system} onChange={setSystem} />
        )}
        <ResultCount count={results.length} />
      </div>
      {results.length > 0 ? (
        <MaterialList materials={results} labelledBy={HEADING_ID} />
      ) : (
        <NoResults onReset={reset} />
      )}
    </>
  );
}

export function OverviewPage() {
  const { t } = useI18n();
  const { state, retry } = useCatalog();
  const headingRef = useRef<HTMLHeadingElement>(null);
  return (
    <section className="px-4 pb-8">
      <h1
        ref={headingRef}
        tabIndex={-1}
        id={HEADING_ID}
        className="py-3 text-large-title font-bold outline-none"
      >
        {t('overview:title')}
      </h1>
      {state.status === 'ready' && state.sorted.length > 0 ? (
        <>
          <OverviewStatus />
          <SearchAndList state={state} />
        </>
      ) : (
        <CatalogStatusView state={state} onRetry={retry} returnFocusRef={headingRef} />
      )}
    </section>
  );
}
