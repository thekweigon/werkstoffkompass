import { forwardRef } from 'react';
import { navigate } from '../../app/router';
import { useI18n } from '../../i18n';

/** Unknown material id (US-003/AK-8). The heading is focusable so focus can move there after navigation. */
export const MaterialNotFound = forwardRef<HTMLHeadingElement>(function MaterialNotFound(_, ref) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-start gap-3 py-4">
      <h1 ref={ref} tabIndex={-1} className="text-title font-bold">
        {t('detail:notFound.title')}
      </h1>
      <p className="text-label-secondary">{t('detail:notFound.hint')}</p>
      <button
        type="button"
        onClick={() => navigate({ name: 'overview', query: {} })}
        className="min-h-tap rounded-lg bg-accent px-6 font-semibold text-accent-contrast"
      >
        {t('detail:notFound.toOverview')}
      </button>
    </div>
  );
});
