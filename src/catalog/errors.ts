export type CatalogLoadErrorKind = 'network' | 'http' | 'timeout' | 'format' | 'auth';

export class CatalogLoadError extends Error {
  readonly kind: CatalogLoadErrorKind;
  /** True when the failure happened after the response had arrived (body cut off midway, US-008/AK-6). */
  readonly incomplete: boolean;

  constructor(
    kind: CatalogLoadErrorKind,
    message?: string,
    options?: { cause?: unknown; incomplete?: boolean },
  ) {
    super(message ?? `Catalog load failed: ${kind}`, options);
    this.name = 'CatalogLoadError';
    this.kind = kind;
    this.incomplete = options?.incomplete ?? false;
  }
}
