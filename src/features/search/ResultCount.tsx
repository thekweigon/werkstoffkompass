import { useI18n } from '../../i18n';
import { formatCount } from '../../i18n/format';

/** Live region announcing the number of hits, also for 0 (US-002/AK-7). Always rendered so changes are announced. */
export function ResultCount({ count }: { count: number }) {
  const { t, lang } = useI18n();
  return (
    <p aria-live="polite" data-testid="result-count" className="text-footnote text-label-secondary">
      {t('search:count', { count, n: formatCount(count, lang) })}
    </p>
  );
}
