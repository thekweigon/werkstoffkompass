import { useId, useRef } from 'react';
import { useI18n } from '../../i18n';

/** Search field with a visible label and a clear button (US-002/AK-10). */
export function SearchBar({ value, onChange }: { value: string; onChange(value: string): void }) {
  const { t } = useI18n();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-footnote font-semibold text-label-secondary">
        {t('search:term.label')}
      </label>
      <div className="flex items-center rounded-lg border border-label-secondary bg-surface">
        <input
          ref={inputRef}
          id={id}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 rounded-lg bg-transparent px-3 text-body text-label [&::-webkit-search-cancel-button]:appearance-none"
        />
        {value !== '' && (
          <button
            type="button"
            aria-label={t('search:term.clear')}
            onClick={() => {
              onChange('');
              inputRef.current?.focus();
            }}
            className="flex min-h-tap min-w-tap items-center justify-center text-label-secondary"
          >
            <svg aria-hidden="true" focusable="false" viewBox="0 0 14 14" className="h-3.5 w-3.5">
              <path
                d="M2 2l10 10M12 2L2 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
