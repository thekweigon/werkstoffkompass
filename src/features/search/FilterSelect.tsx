import { useId } from 'react';
import { useI18n } from '../../i18n';

export interface FilterOption {
  value: string;
  label: string;
  /** Set if the label is in another language than the app (WCAG 3.1.2). */
  lang?: string | undefined;
}

/** Native select with a visible label and the option "All" (value ''), shared by both filters. */
export function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly FilterOption[];
  onChange(value: string): void;
}) {
  const { t } = useI18n();
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-footnote font-semibold text-label-secondary">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-tap w-full rounded-lg border border-label-secondary bg-surface px-3 text-body text-label"
      >
        <option value="">{t('search:all')}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value} lang={o.lang}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
