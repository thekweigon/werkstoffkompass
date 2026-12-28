import type { Catalog, Material } from '../../domain/catalog';
import { useI18n } from '../../i18n';

/** Data source of the material and the demo-data disclaimer (US-003/AK-7). */
export function SourceNote({ catalog, material }: { catalog: Catalog; material: Material }) {
  const { t } = useI18n();
  const source = catalog.sources.find((s) => s.id === material.sourceId);
  return (
    <section aria-labelledby="detail-source-heading" className="flex flex-col gap-1">
      <h2 id="detail-source-heading" className="text-headline font-semibold">
        {t('detail:source.heading')}
      </h2>
      {source ? (
        <p className="break-words">
          {source.title}{' '}
          <span className="text-label-secondary">
            ({t('detail:source.publisher')}: {source.publisher}; {t('detail:source.license')}:{' '}
            {source.license})
          </span>
        </p>
      ) : null}
      <p className="text-footnote text-label-secondary">{t('detail:source.disclaimer')}</p>
    </section>
  );
}
