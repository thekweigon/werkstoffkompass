import type { ReactNode } from 'react';
import { LanguageSwitcher } from '../features/language/LanguageSwitcher';
import { useI18n } from '../i18n';

// iOS-style navigation bar. Container query in em, so it scales with the text size.
// From a container width of 34 em: title centered over the whole bar (3-column grid), language switcher at the
// trailing edge. Below 34 em (e.g. iPhone portrait 320-430 px at normal text size) the bar is a wrapping flex row:
// if title and switcher fit on one line, the title is centered only in the space next to the switcher, not over
// the whole bar; otherwise the title takes the first line and the switcher wraps below it, right-aligned.
// The flex basis is the title's own width (not a fixed one), so the title is never squeezed into breaking.
// Either way the page never scrolls horizontally (320 px, 200 % text).
// At 390 px both fit on one line (compact switcher padding), which keeps the first list entry fully visible on a
// 390 x 664 viewport: tapping it needs no scrolling, and back shows the top again (US-003/AK-4).
// leading-6 keeps the bar height at whole pixels when the title has its own line (US-022).
// The title is not a heading; each page owns its h1.
export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div>
      <a href="#main" className="sr-only focus:not-sr-only">
        {t('common:app.skipToContent')}
      </a>
      <header
        data-slot="app-header"
        className="@container sticky top-0 z-10 border-b border-separator bg-surface px-4 py-1"
      >
        <div className="flex flex-wrap items-center justify-center gap-x-2 @min-[34em]:grid @min-[34em]:grid-cols-[1fr_auto_1fr]">
          <p className="min-w-0 flex-auto text-center text-headline leading-6 font-semibold wrap-break-word @min-[34em]:col-start-2 @min-[34em]:flex-none">
            {t('common:app.title')}
          </p>
          <div className="ml-auto @min-[34em]:col-start-3 @min-[34em]:justify-self-end">
            <LanguageSwitcher />
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
