import type { ElementSymbol } from '../../domain/catalog';
import { useI18n } from '../../i18n';
import { FilterSelect } from './FilterSelect';

/** Element filter with options like "Cr – Chrom"; only elements occurring in the catalog (US-002/AK-11). */
export function ElementFilter({
  elements,
  value,
  onChange,
}: {
  elements: readonly ElementSymbol[];
  value: string;
  onChange(value: string): void;
}) {
  const { t, catalogText } = useI18n();
  return (
    <FilterSelect
      label={t('search:element.label')}
      value={value}
      onChange={onChange}
      options={elements.map((symbol) => {
        const ct = catalogText('element', symbol);
        return {
          value: symbol,
          label: t('search:element.option', { symbol, name: ct.text }),
          lang: ct.lang,
        };
      })}
    />
  );
}
