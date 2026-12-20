// Hand-written mirror of schemas/catalog/v1/catalog.schema.json (ADR-0002).
export type GroupId = string;
export type ElementSymbol = string;

export interface Designation {
  system: string;
  value: string;
}

export type CompositionEntry =
  | { element: ElementSymbol; min?: number; max?: number } // at least one of min/max
  | { element: ElementSymbol; value: number }
  | { element: ElementSymbol; balance: true };

export interface Material {
  id: string;
  number: string;
  name: string;
  group: GroupId;
  standard: string;
  designations?: Designation[];
  composition: CompositionEntry[];
  sourceId: string;
}

export interface Source {
  id: string;
  title: string;
  publisher: string;
  url: string;
  license: string;
  accessed: string;
}

export interface Catalog {
  schemaVersion: string;
  catalogVersion: string;
  groups: { id: GroupId; order: number }[];
  sources: Source[];
  materials: Material[];
}
