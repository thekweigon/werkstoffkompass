import { useEffect, useId, useRef } from 'react';
import { useCatalog } from '../../app/catalog';
import { useScrollCompensation } from '../../app/scroll/useScrollCompensation';
import { useAppUpdate } from '../../app/updates';
import { useI18n } from '../../i18n';

/**
 * One notice. The `role="status"` region is always present and holds only the text, so that screen
 * readers announce the text when it appears; the button sits outside the region (not read with it).
 */
function Notice({
  text,
  action,
  onAction,
}: {
  text: string | null;
  action: string;
  onAction(): void;
}) {
  const textId = useId();
  return (
    <div
      className={
        // Spacing only while visible: empty regions stay in the DOM but take no room.
        text === null
          ? undefined
          : 'mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-separator bg-surface px-4 py-2'
      }
    >
      <div role="status" className="min-w-0 flex-[1_1_10em]">
        {text === null ? null : (
          <p id={textId} className="wrap-break-word">
            {text}
          </p>
        )}
      </div>
      {text === null ? null : (
        <button
          type="button"
          aria-describedby={textId}
          onClick={onAction}
          className="min-h-tap max-w-full rounded-lg bg-accent px-4 font-semibold wrap-anywhere text-accent-contrast"
        >
          {action}
        </button>
      )}
    </div>
  );
}

/**
 * Notices about newer versions, in the page flow above the routes (never an overlay, US-008/AK-10).
 * Shown only for a usable catalog (US-008/AK-11).
 */
export function UpdateNotices() {
  const { t } = useI18n();
  const { state, pending, generation, applyPending } = useCatalog();
  const app = useAppUpdate();
  const focusAfterApply = useRef(false);
  const blockRef = useScrollCompensation();

  // "Jetzt anzeigen" removes its own button: focus goes to the heading of the view shown now, so it does not
  // fall back to the page (WCAG 2.4.3). Runs after the new catalog is rendered; scroll stays unchanged.
  useEffect(() => {
    if (!focusAfterApply.current) return;
    focusAfterApply.current = false;
    (
      document.querySelector<HTMLElement>('main h1') ?? document.querySelector<HTMLElement>('h1')
    )?.focus({ preventScroll: true });
  }, [generation]);

  if (state.status !== 'ready' || state.sorted.length === 0) return null;

  return (
    <div ref={blockRef} className="flex flex-col px-4">
      <Notice
        text={app.ready ? t('updates:appUpdate.text') : null}
        action={t('updates:appUpdate.action')}
        onAction={app.apply}
      />
      <Notice
        text={pending !== null ? t('updates:catalogUpdate.text') : null}
        action={t('updates:catalogUpdate.action')}
        onAction={() => {
          focusAfterApply.current = true;
          applyPending();
        }}
      />
    </div>
  );
}
