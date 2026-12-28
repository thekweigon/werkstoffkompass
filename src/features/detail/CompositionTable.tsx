import { classifyContent } from '../../domain/composition';
import type { Material } from '../../domain/catalog';
import { useI18n } from '../../i18n';
import { formatContent } from '../../i18n/format';

const CELL = 'px-2 py-2 text-left align-top wrap-break-word min-[375px]:px-4';
// 375 px is the narrowest width of current iPhones; below it (320 px) every pixel counts, so the detail view
// narrows its page margin (DetailPage) and the symbol and name columns give up right padding. This leaves room
// to spare around "Element", "Molybdenum" and the longest content range, also with other system fonts (US-022).
const CELL_NAME = 'py-2 pr-1 pl-2 text-left align-top wrap-break-word min-[375px]:px-4';
// The symbol column holds 1-2 characters; its header "Element" is the widest content, so it has no right padding
// at any width (the next column brings its own left padding).
const CELL_SYMBOL = 'py-2 pr-0 pl-2 text-left align-top wrap-break-word';

/**
 * A range "min – max" may only break after the dash, never inside a number; signs stay with their number.
 * Uses no-break spaces (not nowrap), so that an overlong value can still break inside the word at 200 % text size
 * and the table never overflows. Only the typography changes, formatContent stays the single formatter.
 */
function typographicContent(text: string): string {
  return text.replace(' – ', '\u00A0– ').replace(/^([≤≥]) /, '$1\u00A0');
}

/** One row per alloying element, in catalog order (US-003/AK-2, AK-3, AK-6). */
export function CompositionTable({ material }: { material: Material }) {
  const { t, lang, catalogText } = useI18n();
  return (
    <table className="w-full table-fixed border-collapse rounded-xl bg-surface">
      <caption className="sr-only">{t('detail:composition.caption')}</caption>
      <thead>
        <tr className="border-b border-separator text-footnote text-label-secondary">
          {/* Fixed layout with percentage widths (symbol 20 %, name 42 %, content 38 %;
              below 375 px symbol 21 %, name 41 %): the table can never overflow, whatever the text size.
              Words break inside the word only if they exceed their column. */}
          <th scope="col" className={`${CELL_SYMBOL} w-[21%] min-[375px]:w-[20%]`}>
            {t('detail:composition.element')}
          </th>
          <th scope="col" className={CELL_NAME}>
            {t('detail:composition.name')}
          </th>
          <th scope="col" className={`${CELL} w-[38%] text-right`}>
            {t('detail:composition.content')}
          </th>
        </tr>
      </thead>
      <tbody>
        {material.composition.map((entry) => {
          const name = catalogText('element', entry.element);
          return (
            <tr key={entry.element} className="border-b border-separator last:border-b-0">
              <th scope="row" className={`${CELL_SYMBOL} font-semibold`}>
                {entry.element}
              </th>
              <td className={CELL_NAME}>
                <span lang={name.lang} className="hyphens-auto">
                  {name.text}
                </span>
              </td>
              <td className={`${CELL} text-right tabular-nums`}>
                {typographicContent(formatContent(classifyContent(entry), lang, t))}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
