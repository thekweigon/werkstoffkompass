import { useI18n } from '../../i18n';
import { FilterSelect } from './FilterSelect';

/** Norm system filter; offers only systems occurring in the catalog, names untranslated (US-010/AK-2). */
export function SystemFilter({
  systems,
  value,
  onChange,
}: {
  systems: readonly string[];
  value: string;
  onChange(value: string): void;
}) {
  const { t } = useI18n();
  return (
    <FilterSelect
      label={t('search:system.label')}
      value={value}
      onChange={onChange}
      options={systems.map((s) => ({ value: s, label: s }))}
    />
  );
}
