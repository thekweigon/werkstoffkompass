# ADR-0004: Routing on static hosting – hash addresses, state of the overview in the address

> English version of [`docs/architecture/adr/0004-routing-statisches-hosting.md`](../../../architecture/adr/0004-routing-statisches-hosting.md). The German file is the source.

- **Status:** accepted (Approval 1 by PO, 2026-12-09)
- **Date:** 2026-12-09
- **Reference:** US-001 AK-3, US-002, US-003 AK-4, AK-5, AK-8, AK-10, NFR-08, quality goal 2

## Context
The detail view needs its own address that can be opened directly (US-003 AK-5), also in the freshly started home screen app. Hosting is still open (question to the PO) and is static; many static hosts (e.g. GitHub Pages) have no fallback rule “all paths → index.html”. Back navigation should preserve search, filters and scroll position (US-003 AK-4).

## Options
| Option | Advantages | Disadvantages |
|---|---|---|
| **A: Hash addresses** `#/material/1.4301` | works on any static hosting, under any subpath, in a later Capacitor shell and without server configuration | addresses with `#`, irrelevant for search engines (no requirement) |
| B: History API paths `/material/1.4301` | nicer addresses | needs a server fallback rule or the `404.html` trick; on GitHub Pages HTTP status 404 for deep links; subpath configuration |
| C: react-router (HashRouter) | well known, many functions | runtime dependency (~20 KB gz) for two routes |

## Decision
Option A with a small router of our own in `src/app/router/` (no dependency):
- `parseRoute(hash: string): Route` and `formatRoute(route: Route): string` are pure functions.
  `Route = { name: 'overview', query: OverviewQuery } | { name: 'detail', id: string } | { name: 'notFound' }`.
  `OverviewQuery = { q?: string; group?: string; element?: string }`.
- Addresses: overview `#/` or `#/?q=1.43&group=stainless-steel&element=Ni`; detail `#/material/<id>` (id from the catalog, URL-encoded).
- `useRoute()` subscribes to `hashchange`; `navigate(route, { replace })` uses `history.pushState`/`replaceState` and is the **only** place for navigation (guard G7).
- Search and filters write the address with `replace` (no history entries per keystroke); opening a material creates a history entry. The back gesture and the app's own back button (`history.back()`, without a predecessor `navigate(overview)`) thus restore search and filters.
- The scroll position of the overview is saved in memory (module state) when leaving and restored after the list has been rendered; the catalog stays loaded in the app state across route changes (no reloading).
- Unknown material id → view “Werkstoff nicht gefunden” (Material not found) (US-003 AK-8); unknown path → overview.

## Consequences
- Deep links work without hosting configuration; release 1 can be fully tested with `vite preview`.
- Switching to path addresses is possible later: only `src/app/router/` changes.
- Filtered overviews can be shared as an address (side effect, no requirement).

## Change in release 2 (accepted, Approval 1 PO, 2026-12-10)
- `OverviewQuery` gets `system` (US-010): `OverviewQuery = { q?: string; group?: string; element?: string; system?: string }`, address e.g. `#/?q=304&system=AISI`. Order in `formatRoute`: `q`, `group`, `element`, `system`. A value that the catalog does not offer is ignored, as with group and element (US-010 AK-5).
- The comparison route (`compare`, US-011) is deferred; the router stays open for it.
- Page titles (US-014) are created centrally from the route and catalog state (`src/app/title/`), not in each view. `titleFor(route, state, t)` distinguishes all `Route['name']` exhaustively (`switch` with a `never` check); a new route without a title makes the type check and test fail (US-014 AK-8).
- The service worker (ADR-0009) answers every navigation with the precached app shell; as before, hash and query are only evaluated by `parseRoute`. As a result, deep links also work offline.
