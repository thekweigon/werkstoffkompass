import { useRef } from 'react';
import { useCatalog } from '../../app/catalog';
import { useI18n } from '../../i18n';
import type { useManualCheck } from './useManualCheck';

/**
 * Manual check for a newer catalog (US-008/AK-5, AK-6). The result is announced in an always-present
 * polite live region; the check ends at the latest with the repository timeout (8 s).
 */
export function CatalogCheckButton({ check }: { check: ReturnType<typeof useManualCheck> }) {
  const { t } = useI18n();
  const { state } = useCatalog();
  const { result, announce, run } = check;
  const mainRef = useRef<HTMLButtonElement>(null);

  if (state.status !== 'ready' || state.sorted.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pb-3">
      <button
        ref={mainRef}
        type="button"
        onClick={() => void run()}
        aria-disabled={result === 'checking'}
        className="min-h-tap max-w-full rounded-lg border border-separator bg-surface px-4 font-semibold wrap-anywhere text-accent aria-disabled:opacity-60"
      >
        {t('updates:check.action')}
      </button>
      <p
        aria-live={announce ? 'polite' : 'off'}
        data-testid="check-result"
        className="min-w-0 wrap-break-word text-footnote text-label-secondary"
      >
        {result ? t(`updates:check.${result}`) : null}
      </p>
      {result === 'failed' && (
        <button
          type="button"
          onClick={() => {
            // The retry button disappears with this click: keep the focus on the main button (WCAG 2.4.3).
            mainRef.current?.focus();
            void run();
          }}
          className="min-h-tap max-w-full rounded-lg bg-accent px-4 font-semibold wrap-anywhere text-accent-contrast"
        >
          {t('updates:check.retry')}
        </button>
      )}
    </div>
  );
}
