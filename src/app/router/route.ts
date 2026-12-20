// Pure route parsing/formatting (ADR-0004). No browser access in this file.

export type OverviewQuery = { q?: string; group?: string; element?: string; system?: string };
export type Route =
  | { name: 'overview'; query: OverviewQuery }
  | { name: 'detail'; id: string }
  | { name: 'notFound' };

/** All route names; tests use it so that every route needs a page title (US-014/AK-8). */
export const ROUTE_NAMES = [
  'overview',
  'detail',
  'notFound',
] as const satisfies readonly Route['name'][];

// Compile-time completeness check (no runtime effect): fails to compile if a Route name is missing above.
type AssertNever<T extends never> = T;
export type RouteNamesComplete = AssertNever<Exclude<Route['name'], (typeof ROUTE_NAMES)[number]>>;

const QUERY_KEYS = ['q', 'group', 'element', 'system'] as const;
const DETAIL_PREFIX = '/material/';

function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return null;
  }
}

function parseQuery(search: string): OverviewQuery {
  const query: OverviewQuery = {};
  for (const pair of search.split('&')) {
    if (pair === '') continue;
    const eq = pair.indexOf('=');
    const rawKey = eq === -1 ? pair : pair.slice(0, eq);
    const rawValue = eq === -1 ? '' : pair.slice(eq + 1);
    const key = safeDecode(rawKey);
    const value = safeDecode(rawValue);
    if (value === null || value === '') continue;
    if (key === 'q' || key === 'group' || key === 'element' || key === 'system') query[key] = value;
  }
  return query;
}

export function parseRoute(hash: string): Route {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const qIndex = raw.indexOf('?');
  const path = qIndex === -1 ? raw : raw.slice(0, qIndex);
  const search = qIndex === -1 ? '' : raw.slice(qIndex + 1);

  if (path === '' || path === '/') return { name: 'overview', query: parseQuery(search) };
  if (path.startsWith(DETAIL_PREFIX)) {
    const rawId = path.slice(DETAIL_PREFIX.length);
    const id = safeDecode(rawId.replace(/\+/g, '%2B'));
    if (id !== null && id !== '' && !rawId.includes('/')) return { name: 'detail', id };
  }
  return { name: 'notFound' };
}

export function formatRoute(route: Route): string {
  switch (route.name) {
    case 'detail':
      return `#${DETAIL_PREFIX}${encodeURIComponent(route.id)}`;
    case 'overview': {
      const parts: string[] = [];
      for (const key of QUERY_KEYS) {
        const value = route.query[key];
        if (value !== undefined && value !== '') {
          parts.push(`${key}=${encodeURIComponent(value)}`);
        }
      }
      return parts.length === 0 ? '#/' : `#/?${parts.join('&')}`;
    }
    case 'notFound':
      return '#/';
  }
}
