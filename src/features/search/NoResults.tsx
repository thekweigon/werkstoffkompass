import { useI18n } from '../../i18n';

/** Shown when nothing matches; one button resets search and filters (US-002/AK-6). */
export function NoResults({ onReset }: { onReset(): void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <p className="text-headline font-semibold">{t('search:none.title')}</p>
      <p className="text-label-secondary">{t('search:none.hint')}</p>
      <button
        type="button"
        onClick={onReset}
        className="min-h-tap rounded-lg bg-accent px-6 font-semibold text-accent-contrast"
      >
        {t('search:none.reset')}
      </button>
    </div>
  );
}
