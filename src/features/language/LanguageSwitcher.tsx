import { useI18n } from '../../i18n';

/**
 * iOS-like segmented control: one button per registered language (NFR-11, US-004/AK-2, AK-10).
 * The group label is read by VoiceOver; each option is named in its own language.
 */
export function LanguageSwitcher() {
  const { t, lang, languages, setLanguage } = useI18n();
  return (
    <div
      role="group"
      aria-label={t('language:label')}
      className="inline-flex max-w-full flex-wrap rounded-lg bg-bg p-0.5 text-footnote font-semibold"
    >
      {languages.map((meta) => {
        const selected = meta.code === lang;
        return (
          <button
            key={meta.code}
            type="button"
            lang={meta.code}
            aria-pressed={selected}
            onClick={() => setLanguage(meta.code)}
            className={
              'min-h-tap min-w-tap wrap-break-word rounded-md px-2 min-[375px]:px-3 ' +
              (selected ? 'bg-accent text-accent-contrast' : 'text-accent')
            }
          >
            {meta.nativeName}
          </button>
        );
      })}
    </div>
  );
}
