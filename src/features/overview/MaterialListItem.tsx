import type { Material } from '../../domain/catalog';
import { useI18n } from '../../i18n';
import { formatRoute, navigate } from '../../app/router';

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 8 14"
      className="h-3.5 w-2 shrink-0 text-label-secondary"
    >
      <path
        d="M1 1l6 6-6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** One list entry: a single link whose text (number, short name, group) is also its accessible name. */
export function MaterialListItem({ material }: { material: Material }) {
  const { catalogText } = useI18n();
  const group = catalogText('group', material.group);
  return (
    <li>
      <a
        href={formatRoute({ name: 'detail', id: material.id })}
        onClick={(event) => {
          // Keep native behaviour for new tab/window/download clicks; otherwise route through navigate() (ADR-0004).
          if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          )
            return;
          event.preventDefault();
          navigate({ name: 'detail', id: material.id });
        }}
        className="flex min-h-tap items-center gap-3 px-4 py-2"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-headline font-semibold break-words">{material.number}</span>{' '}
          <span className="block break-words">{material.name}</span>{' '}
          <span className="block text-footnote text-label-secondary">
            <span lang={group.lang}>{group.text}</span>
          </span>
        </span>
        <Chevron />
      </a>
    </li>
  );
}
