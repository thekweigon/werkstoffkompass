import { useEffect, useRef, type ReactNode } from 'react';
import { useCatalog } from '../../app/catalog';
import { goBack } from '../../app/router';
import { findMaterial } from '../../domain/composition';
import type { Material } from '../../domain/catalog';
import { useI18n } from '../../i18n';
import { CatalogStatusView } from '../status/CatalogStatusView';
import { CompositionTable } from './CompositionTable';
import { MaterialNotFound } from './MaterialNotFound';
import { Equivalents } from './Equivalents';
import { SourceNote } from './SourceNote';

function BackIcon() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 8 14"
      className="h-3.5 w-2 shrink-0 rotate-180"
    >
      <path
        d="M1 1l6 6-6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** iOS-style header; the back button is the in-app way back (US-003/AK-10, at least 44 x 44 px). */
function BackButton() {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={() => goBack({ name: 'overview', query: {} })}
      className="-ml-2 flex min-h-tap min-w-tap items-center gap-1 px-2 text-accent"
    >
      <BackIcon />
      <span>{t('detail:back')}</span>
    </button>
  );
}

function Metadata({ material }: { material: Material }) {
  const { t, catalogText } = useI18n();
  const group = catalogText('group', material.group);
  const rows: [string, ReactNode][] = [
    [t('detail:meta.number'), material.number],
    [t('detail:meta.name'), material.name],
    [t('detail:meta.group'), <span lang={group.lang}>{group.text}</span>],
    [t('detail:meta.standard'), material.standard],
  ];
  return (
    <section aria-labelledby="detail-meta-heading" className="flex flex-col gap-2">
      <h2 id="detail-meta-heading" className="text-headline font-semibold">
        {t('detail:meta.heading')}
      </h2>
      <dl className="grid grid-cols-1 gap-y-3 min-[480px]:grid-cols-[minmax(0,10em)_minmax(0,1fr)] min-[480px]:gap-x-4 min-[480px]:gap-y-1 rounded-xl bg-surface p-4">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="grid gap-y-0.5 min-[480px]:col-span-2 min-[480px]:grid-cols-subgrid"
          >
            <dt className="min-w-0 wrap-break-word text-label-secondary">{label}</dt>
            <dd className="min-w-0 wrap-break-word">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Detail view of one material by catalog id (US-003). Also reachable by direct address (AK-5). */
export function DetailPage({ id }: { id: string }) {
  const { t } = useI18n();
  const { state, retry } = useCatalog();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const material = state.status === 'ready' ? findMaterial(state.catalog, id) : undefined;
  const found = material !== undefined;
  const ready = state.status === 'ready';

  // A new detail view starts at the top, with focus on the heading (screen reader announces the new page).
  useEffect(() => {
    if (!ready) return;
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [id, ready, found]);

  // Below 375 px the page margin is halved, which gives the composition table more width (US-022).
  return (
    <section className="px-2 pb-8 min-[375px]:px-4">
      <header className="py-1">
        <BackButton />
      </header>
      {state.status !== 'ready' ? (
        <CatalogStatusView state={state} onRetry={retry} />
      ) : material ? (
        <div className="flex flex-col gap-6">
          <h1 ref={headingRef} tabIndex={-1} className="text-large-title font-bold wrap-break-word">
            {material.name}
          </h1>
          <Metadata material={material} />
          <section aria-labelledby="detail-composition-heading" className="flex flex-col gap-2">
            <h2 id="detail-composition-heading" className="text-headline font-semibold">
              {t('detail:composition.heading')}
            </h2>
            <CompositionTable material={material} />
          </section>
          <Equivalents material={material} sorted={state.sorted} />
          <SourceNote catalog={state.catalog} material={material} />
        </div>
      ) : (
        <MaterialNotFound ref={headingRef} />
      )}
    </section>
  );
}
