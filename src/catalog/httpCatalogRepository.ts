import type { Catalog } from '../domain/catalog';
import type { CatalogRepository } from './CatalogRepository';
import { CatalogLoadError } from './errors';
import { parseCatalog } from './parseCatalog';

export const DEFAULT_CATALOG_URL = './data/catalog.json';
export const DEFAULT_TIMEOUT_MS = 8000; // keeps the error message well within NFR-10 (10 s)

/** A parsed catalog together with the exact response text (needed for the content comparison, ADR-0009). */
export interface FetchedCatalog {
  catalog: Catalog;
  text: string;
}

export class HttpCatalogRepository implements CatalogRepository {
  private readonly url: string;
  private readonly timeoutMs: number;

  constructor(url?: string, timeoutMs: number = DEFAULT_TIMEOUT_MS) {
    // An empty VITE_CATALOG_URL means "use the default".
    this.url = url || import.meta.env.VITE_CATALOG_URL || DEFAULT_CATALOG_URL;
    this.timeoutMs = timeoutMs;
  }

  async load(signal?: AbortSignal): Promise<Catalog> {
    return (await this.fetchCatalog(signal)).catalog;
  }

  /** Fetches, reads completely and validates the catalog (US-015); returns the raw text as well. */
  async fetchCatalog(signal?: AbortSignal): Promise<FetchedCatalog> {
    // Own timer instead of AbortSignal.timeout so that the limit also covers reading the body
    // and can be tested with fake timers.
    const controller = new AbortController();
    let timedOut = false;
    const onAbort = () => controller.abort();
    if (signal?.aborted) controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, this.timeoutMs);

    try {
      let response: Response;
      try {
        response = await fetch(this.url, {
          signal: controller.signal,
          cache: 'no-cache',
          // Never follow a redirect: the access gate answers an expired session with a 302 to a foreign origin
          // (US-020, ADR-0012); following it would end in a CORS/CSP error that looks like "offline" (AK-7).
          redirect: 'manual',
        });
      } catch (cause) {
        throw this.classify(cause, timedOut, signal);
      }
      // Sign-in needed (US-020/AK-1, AK-2): any redirect, 401/403, or an HTML page instead of the catalog.
      if (
        response.type === 'opaqueredirect' ||
        response.status === 401 ||
        response.status === 403
      ) {
        throw new CatalogLoadError('auth', `Sign-in required (HTTP ${response.status})`);
      }
      if (!response.ok) {
        throw new CatalogLoadError('http', `Catalog request failed with HTTP ${response.status}`);
      }
      if ((response.headers.get('content-type') ?? '').toLowerCase().includes('text/html')) {
        throw new CatalogLoadError('auth', 'Sign-in required (HTML response)'); // body is not read
      }
      let text: string;
      try {
        text = await response.text();
      } catch (cause) {
        // The server answered, but the body was cut off midway: never a partial catalog. The kind stays "network"
        // (a lost connection is the usual cause, so the first start shows the connection message, US-001/AK-5);
        // `incomplete` marks that the response had arrived, so that a manual check reports a failure (US-008/AK-6).
        // A timeout while reading stays a timeout, and a cancel by the caller is no error at all.
        if (timedOut || signal?.aborted) throw this.classify(cause, timedOut, signal);
        throw new CatalogLoadError('network', 'Catalog response is incomplete', {
          cause,
          incomplete: true,
        });
      }
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch (cause) {
        throw new CatalogLoadError('format', 'Catalog is not valid JSON', { cause });
      }
      return { catalog: parseCatalog(json), text };
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  private classify(cause: unknown, timedOut: boolean, signal?: AbortSignal): unknown {
    if (timedOut) return new CatalogLoadError('timeout', 'Catalog request timed out', { cause });
    if (signal?.aborted) return cause; // caller cancelled: not a load error
    return new CatalogLoadError('network', 'Catalog request failed', { cause });
  }
}
