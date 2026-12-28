import { formatRoute, navigate } from '../../app/router';
import type { Material } from '../../domain/catalog';
import { designationsBySystem, materialsWithSameDesignation } from '../../domain/designations';
import { useI18n } from '../../i18n';

/** Equivalents in other norms and links to other materials with the same designation (US-009). */
export function Equivalents({
  material,
  sorted,
}: {
  material: Material;
  sorted: readonly Material[];
}) {
  const { t } = useI18n();
  const groups = designationsBySystem(material);
  if (groups.length === 0) return null; // AK-3
  const same = materialsWithSameDesignation(material, sorted);
  return (
    <section aria-labelledby="detail-equivalents-heading" className="flex flex-col gap-2">
      <h2 id="detail-equivalents-heading" className="text-headline font-semibold">
        {t('equivalents:heading')}
      </h2>
      <p className="text-footnote text-label-secondary">{t('equivalents:note')}</p>
      <dl className="grid grid-cols-1 gap-y-3 min-[480px]:grid-cols-[minmax(0,10em)_minmax(0,1fr)] min-[480px]:gap-x-4 min-[480px]:gap-y-1 rounded-xl bg-surface p-4">
        {groups.map((g) => (
          <div
            key={g.system}
            className="grid gap-y-0.5 min-[480px]:col-span-2 min-[480px]:grid-cols-subgrid"
          >
            <dt className="min-w-0 wrap-break-word text-label-secondary">{g.system}</dt>
            <dd className="min-w-0 wrap-break-word">{g.values.join(', ')}</dd>
          </div>
        ))}
      </dl>
      {same.map((s, i) => {
        const headingId = `detail-same-designation-${i}`;
        return (
          <div key={`${s.system}\u0000${s.value}`} className="flex flex-col gap-1">
            <h3 id={headingId} className="font-semibold wrap-break-word">
              {t('equivalents:sameDesignation.heading', { system: s.system, value: s.value })}
            </h3>
            <ul aria-labelledby={headingId} className="rounded-xl bg-surface">
              {s.materials.map((o) => (
                <li key={o.id}>
                  <a
                    href={formatRoute({ name: 'detail', id: o.id })}
                    onClick={(event) => {
                      // Native behaviour for new tab/window clicks; otherwise through navigate() (ADR-0004).
                      if (
                        event.defaultPrevented ||
                        event.button !== 0 ||
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey
                      )
                        return;
                      event.preventDefault();
                      navigate({ name: 'detail', id: o.id });
                    }}
                    className="flex min-h-tap min-w-tap items-center px-4 py-2 text-accent"
                  >
                    {/* min-w-0: a flex item must be allowed to shrink, or an unbreakable name overflows */}
                    <span className="min-w-0 wrap-break-word">
                      {t('equivalents:link.label', { number: o.number, name: o.name })}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
