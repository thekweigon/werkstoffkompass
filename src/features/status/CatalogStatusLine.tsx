import { useCatalog } from '../../app/catalog';
import { LoginLink } from './LoginLink';
import { useScrollCompensation } from '../../app/scroll/useScrollCompensation';
import { formatDate, useI18n } from '../../i18n';

/**
 * Shows the catalog date and, when the last check failed at the connection, the offline hint (US-007).
 * The hint sits in an always-present polite live region so changes are announced without moving focus (AK-7).
 * `silent`: a manual check (running or ended offline) speaks for the connection state, so the hint is not
 * announced a second time (US-008/AK-5); region and text stay in the DOM, so nothing flickers.
 * Renders nothing while loading, on error, for an empty catalog or an unusable date (AK-6).
 */
export function CatalogStatusLine({ silent = false }: { silent?: boolean }) {
  const { t, lang } = useI18n();
  const { state, sync } = useCatalog();
  // The hint appears above the list: keep the visible part still while scrolled (US-008/AK-2).
  const blockRef = useScrollCompensation();
  // `sync.offline` keeps the last settled state while a check runs (no flicker offline -> checking -> offline,
  // also not after a remount); it goes away only when a check settles otherwise (AK-4).
  // `offline` and `auth` exclude each other (one settled result). Auth: hint plus sign-in link (US-020/AK-1).
  const hint = sync.auth ? t('offline:authHint') : sync.offline ? t('offline:offlineHint') : null;
  if (state.status !== 'ready' || state.sorted.length === 0) return null;
  const date = formatDate(state.catalog.catalogVersion, lang);
  if (date === '') return null;
  return (
    <div ref={blockRef} className="flex flex-col gap-1 pb-3 text-footnote text-label-secondary">
      <p>{t('offline:catalogVersion', { date })}</p>
      <p aria-live={silent ? 'off' : 'polite'} data-testid="offline-hint">
        {hint}
      </p>
      {sync.auth && (
        <div className="pt-1">
          <LoginLink />
        </div>
      )}
    </div>
  );
}
