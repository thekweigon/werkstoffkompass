import type { GroupId } from '../../domain/catalog';
import { useI18n } from '../../i18n';
import { FilterSelect } from './FilterSelect';

/** Group filter; offers only the given groups (those occurring in the catalog, US-002/AK-11). */
export function GroupFilter({
  groups,
  value,
  onChange,
}: {
  groups: readonly GroupId[];
  value: string;
  onChange(value: string): void;
}) {
  const { t, catalogText } = useI18n();
  return (
    <FilterSelect
      label={t('search:group.label')}
      value={value}
      onChange={onChange}
      options={groups.map((g) => {
        const ct = catalogText('group', g);
        return { value: g, label: ct.text, lang: ct.lang };
      })}
    />
  );
}
