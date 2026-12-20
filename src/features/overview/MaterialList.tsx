import type { Material } from '../../domain/catalog';
import { MaterialListItem } from './MaterialListItem';

/** Grouped iOS-style list: rounded surface with hairline separators between entries
 * (drawn inside the links so neighbouring tap targets abut instead of leaving a gap). */
export function MaterialList({
  materials,
  labelledBy,
}: {
  materials: readonly Material[];
  labelledBy: string;
}) {
  return (
    <ul
      aria-labelledby={labelledBy}
      className="overflow-hidden rounded-xl bg-surface [&>li:not(:last-child)>a]:border-b [&>li:not(:last-child)>a]:border-separator"
    >
      {materials.map((material) => (
        <MaterialListItem key={material.id} material={material} />
      ))}
    </ul>
  );
}
