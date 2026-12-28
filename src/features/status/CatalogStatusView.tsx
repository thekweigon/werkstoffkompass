import { useEffect, useRef, type RefObject } from 'react';
import { useI18n } from '../../i18n';
import { LoginLink } from './LoginLink';
import type { CatalogState } from '../../app/catalog';

/**
 * Shows loading, error (with retry) or empty-catalog feedback; renders nothing for a usable catalog.
 * Reusable by other views (e.g. the detail view, US-003/AK-9).
 *
 * Focus (WCAG 2.4.3, US-001/AK-7): after a retry the pressed button disappears, so focus moves to the
 * loading/error feedback and, once this view is replaced by the content, to `returnFocusRef` (page heading).
 */
export function CatalogStatusView({
  state,
  onRetry,
  returnFocusRef,
}: {
  state: CatalogState;
  onRetry(): void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}) {
  const { t } = useI18n();
  const retried = useRef(false);
  const feedbackRef = useRef<HTMLElement>(null);
  const returnRef = useRef(returnFocusRef);

  useEffect(() => {
    returnRef.current = returnFocusRef;
  });

  useEffect(() => {
    if (retried.current && (state.status === 'loading' || state.status === 'error')) {
      feedbackRef.current?.focus({ preventScroll: true });
    }
  }, [state.status]);

  useEffect(
    () => () => {
      if (retried.current) returnRef.current?.current?.focus({ preventScroll: true });
    },
    [],
  );

  const handleRetry = () => {
    retried.current = true;
    onRetry();
  };

  if (state.status === 'loading') {
    return (
      <p
        ref={feedbackRef as RefObject<HTMLParagraphElement>}
        tabIndex={-1}
        role="status"
        aria-live="polite"
        className="py-8 text-center text-label-secondary outline-none"
      >
        {t('status:loading')}
      </p>
    );
  }

  if (state.status === 'error' && state.error.kind === 'auth') {
    return (
      <div
        ref={feedbackRef as RefObject<HTMLDivElement>}
        tabIndex={-1}
        role="alert"
        className="flex flex-col items-center gap-3 py-8 text-center outline-none"
      >
        <p className="text-headline font-semibold">{t('status:auth.title')}</p>
        <p className="text-label-secondary">{t('status:auth.hint')}</p>
        <LoginLink />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div
        ref={feedbackRef as RefObject<HTMLDivElement>}
        tabIndex={-1}
        role="alert"
        className="flex flex-col items-center gap-3 py-8 text-center outline-none"
      >
        <p className="text-headline font-semibold text-danger">{t('status:error.title')}</p>
        <p className="text-label-secondary">{t(`status:error.${state.error.kind}`)}</p>
        <button
          type="button"
          onClick={handleRetry}
          className="min-h-tap rounded-lg bg-accent px-6 font-semibold text-accent-contrast"
        >
          {t('status:error.retry')}
        </button>
      </div>
    );
  }

  if (state.sorted.length === 0) {
    return (
      <div role="status" className="flex flex-col items-center gap-1 py-8 text-center">
        <p className="text-headline font-semibold">{t('status:empty.title')}</p>
        <p className="text-label-secondary">{t('status:empty.hint')}</p>
      </div>
    );
  }

  return null;
}
