import type { Catalog } from '../domain/catalog';

export interface CatalogRepository {
  load(signal?: AbortSignal): Promise<Catalog>;
}
