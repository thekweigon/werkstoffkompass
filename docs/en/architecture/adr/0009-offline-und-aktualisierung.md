# ADR-0009: Offline use and updates – our own service worker for the app, catalog in IndexedDB

> English version of [`docs/architecture/adr/0009-offline-und-aktualisierung.md`](../../../architecture/adr/0009-offline-und-aktualisierung.md). The German file is the source.

- **Status:** accepted (Approval 1 PO, 2026-12-10)
- **Date:** 2026-12-09
- **Reference:** F-03 (US-005, US-006, US-007, US-008), US-015, NFR-02, NFR-05, NFR-08, NFR-10, NFR-12, NFR-13, quality goals 1–3; supersedes the statement “no service worker” in ADR-0001 and makes “Offline later via service worker (e.g. Workbox)” in ADR-0005 concrete

## Context
From release 2 on, after being opened once with a network connection, the app should start without a network (NFR-12) and show the most recently stored catalog. Decisions of the PO (2026-12-09):
- The **catalog is separate from the app version.** The stored version appears immediately; every time the app is opened with a network connection, a check runs in the background; a new version applies the next time the app is opened or via “Jetzt anzeigen” (Show now) (US-006, US-008). The server version is authoritative, even if a delivery is withdrawn.
- **All or nothing** (NFR-13): A new version replaces the stored one only when fully loaded and checked without errors (US-015).
- **New app version:** notice with “Jetzt neu laden” (Reload now), no forced reload; at the latest after the next complete restart, the new version runs.

Constraints: iOS Safari (current and previous major version) as a browser and home screen app; no background sync when the app is closed; iOS can remove website data when storage is low. Hosting on Cloudflare Pages (ADR-0008) sends `/index.html` to `/` via a redirect. Size budget 500 KB compressed including the service worker (NFR-05). Runtime dependencies only `react`/`react-dom` (ADR-0001).

## Options

### A. Tool for the service worker
| Option | Advantages | Disadvantages |
|---|---|---|
| **A1: our own service worker (~150 lines of TypeScript) + small Vite plugin for the list of files to precache** | no new dependency (quality goal 3, `npm audit` surface unchanged); exactly the two strategies needed; behavior fully readable and testable; a few KB | implement the lifecycle (install/activate/waiting) correctly ourselves; testing effort |
| A2: `vite-plugin-pwa` (Workbox) | proven strategies, manifest generation, update helpers | large chain of build dependencies (workbox-build, Babel, Rollup plugins) with recurring audit messages; configuration hides the behavior; catalog logic (check, all or nothing, status display) would still have to be written ourselves; coupling to Vite major versions |
| A3: only `workbox-*` runtime modules | smaller than A2 | runtime dependency contrary to ADR-0001; still have to generate the list of files ourselves |

### B. Storage location of the catalog
| Option | Advantages | Disadvantages |
|---|---|---|
| B1: service worker keeps `data/catalog.json` in Cache Storage (stale-while-revalidate) | little code in the app | check (US-015) and “all or nothing” would have to run in the worker; the app learns about version, offline status and new versions only via messages; without a service worker (private mode, AK-3) no stored version; catalog and app version would be mixed in the same mechanism |
| **B2: app stores the checked catalog in IndexedDB via a platform port** | check with the existing `parseCatalog`; one write = one transaction (atomic, NFR-13); status for US-007/US-008 directly in the app; testable framework-free; independent of the service worker | IndexedDB API cumbersome (small wrapper of our own); opening occasionally hangs in Safari → time limit needed |
| B3: `localStorage` | simplest API, synchronous | blocks the main thread, string limit ~5 MB (large catalog later), no transaction across several values |

### C. Detecting a new catalog version
| Option | Advantages | Disadvantages |
|---|---|---|
| C1: compare only `catalogVersion` | trivial | several deliveries on the same day are not detected (note in US-006) |
| **C2: compare content (response text identical byte for byte)** | detects every change, including withdrawals; no hash, no crypto API (also works in insecure contexts) | every formatting change counts as a new version (uncritical: it is then stored again once) |
| C3: HTTP `ETag` | saves transfer | Cloudflare behavior not contractual; changes nothing in the logic – the browser uses ETag with `cache: 'no-cache'` anyway |

## Decision
**A1 + B2 + C2.** The service worker is responsible exclusively for the **app version** (app shell); the **catalog** is loaded, checked and stored by the app itself. No new runtime or build dependency.

### 1. Service worker (app shell, US-005)
- **Source** `src/sw/` (TypeScript): `sw.ts` (event wiring only), `strategy.ts` and `precache.ts` (pure, unit-tested functions). `src/sw/` imports only from `src/sw/` (guard G12), so that `dist/sw.js` stays a standalone file without `import` (stage 40 checks this).
- **Build:** a small plugin in `vite.config.ts` outputs `src/sw/sw.ts` as a separate entry point with the fixed name `dist/sw.js` (unhashed, root) and, after bundling, inserts the list of files to precache together with a version identifier. List = all files in `dist/` **except** `_headers`, `sw.js`, `data/**` and `build-id.json` (added by ADR-0013, 2026-12-28); `index.html` is included as `./` (Cloudflare redirects `/index.html` to `/`; Safari must not use a redirected response for navigations). Version identifier = hash over names and content of the listed files; `sw.js` therefore changes exactly when the app changes. If bundling as a second entry point does not work cleanly with Vite 8: alternative path of a second `vite build` run (`build.lib`, format `iife`) for `src/sw/sw.ts` in the same `npm run build`.
- **Registration** only in the production build (`import.meta.env.PROD`), only after the `load` event (does not delay the first load, US-005 AK-5), via the port `src/platform/serviceWorker.ts`: `register('./sw.js', { scope: './', updateViaCache: 'none' })`. If `navigator.serviceWorker` is missing or registration fails, nothing further happens (US-005 AK-3). Dev server without a service worker.
- **install:** load all listed files into the cache `wk-app-<version>` (`cache.addAll`); no automatic `skipWaiting`.
- **activate:** delete all caches with the prefix `wk-app-` except the current one (US-005 AK-4), then `clients.claim()` (on the first visit, the worker takes over the open page without a reload).
- **fetch:** only **GET** to **our own origin** within the scope; everything else is not intercepted (US-005 AK-8).
  - Navigations (`request.mode === 'navigate'`): **cache first** with the precached shell `./`, regardless of hash and query (deep links `#/material/<id>`, US-005 AK-2); network only if the cache is missing.
  - Listed files (`assets/*`, icons, manifest): cache first, network as fallback.
  - Clarification: The only `fetch` outside `src/catalog/` is the network fallback of the worker (marked in the code with `guard-ignore`); the catalog is still loaded only via `src/catalog/`.
  - `data/**` (catalog): **not intercepted** – the app loads the catalog directly (section 2). This way there is exactly one copy of the catalog on the device (US-006 AK-12).
- **Update detection:** The browser checks `sw.js` on every navigation (header `no-cache`, `updateViaCache: 'none'`). In addition, the app calls `registration.update()` when it comes to the foreground (`visibilitychange`), at most once every 60 s (technical throttling, not a business rule), because a resumed home screen app does not navigate.
- **App update notice (US-008 AK-7–AK-9):** If there is a waiting worker (`registration.waiting`) **and** a controlling one (`navigator.serviceWorker.controller`), the port reports “update ready” (exact condition: see “Change (2026-12-10, E2E acceptance US-008)” at the end); the app shows “Neue Version verfügbar” (New version available) with “Jetzt neu laden”. The button sends `{ type: 'SKIP_WAITING' }` to the waiting worker; after `controllerchange`, the port reloads the page once; if no worker is waiting anymore (another tab has already taken over), it reloads once immediately. Without any action, the waiting worker becomes active as soon as no instance of the app is open anymore (iOS: close the app in the app switcher) – US-008 AK-9. The language selection is preserved via `PreferenceStore` (US-008 AK-8).

### 2. Catalog offline (US-006 to US-008)
- **Port** `src/platform/catalogStore.ts` (only place for IndexedDB, guard G1):
  ```ts
  export interface StoredCatalog { text: string; savedAt: string } // raw response text, ISO time
  export interface CatalogStore {
    read(): Promise<StoredCatalog | null>;          // null: nothing stored or store unavailable; never throws
    write(entry: StoredCatalog): Promise<boolean>;  // one readwrite transaction, true only after "complete"
    clear(): Promise<void>;                          // never throws
  }
  export function createIndexedDbCatalogStore(options?: { openTimeoutMs?: number }): CatalogStore; // DB "werkstoffkompass", store "catalog", key "current"
  export function createMemoryCatalogStore(): CatalogStore; // tests, and fallback when IndexedDB is missing
  ```
  Opening with a time limit of 1 s (known hanging of IndexedDB in Safari); time limit, lock, quota or missing API count as “no storage” – the app then works like release 1 (US-006 AK-10). After the first successful save, the port calls `navigator.storage.persist?.()` once (without a user interface, the result is ignored); there is no guarantee against deletion by iOS.
- **Data access** `src/catalog/` (framework-free):
  ```ts
  // httpCatalogRepository.ts – extended, behaviour of load() unchanged
  export interface FetchedCatalog { catalog: Catalog; text: string }
  fetchCatalog(signal?: AbortSignal): Promise<FetchedCatalog>; // fetch(url, { cache: 'no-cache' }), timeout 8 s, parseCatalog (US-015)
  // offlineCatalogRepository.ts – new
  export type CatalogOrigin = 'stored' | 'network';
  export interface CatalogSnapshot { catalog: Catalog; text: string; origin: CatalogOrigin }
  export type CheckOutcome =
    | { kind: 'unchanged' }                                   // server text === stored text (US-006 AK-9)
    | { kind: 'updated'; snapshot: CatalogSnapshot }          // valid, different, saved (AK-7)
    | { kind: 'unsaved'; snapshot: CatalogSnapshot }          // valid, different, store failed (AK-10)
    | { kind: 'offline'; error: CatalogLoadError }            // network | timeout (US-007 AK-3)
    | { kind: 'failed'; error: CatalogLoadError };            // http | format (AK-8, US-008 AK-6)
  export class OfflineFirstCatalogRepository implements CatalogRepository {
    constructor(remote: { fetchCatalog(signal?: AbortSignal): Promise<FetchedCatalog> }, store: CatalogStore);
    open(signal?: AbortSignal): Promise<CatalogSnapshot>; // stored and valid -> origin 'stored' at once; else fetch + save -> 'network'
    load(signal?: AbortSignal): Promise<Catalog>;         // = open().catalog (keeps the CatalogRepository contract)
    check(signal?: AbortSignal): Promise<CheckOutcome>;   // never touches the stored entry unless the new one is valid
  }
  ```
  - **Start:** read the stored entry and check it with `parseCatalog`. Valid → show immediately (US-006 AK-1, AK-6: no waiting for the network). Damaged or unknown major version → delete the entry and continue as without storage (AK-11). Without storage → load as in release 1 (time limit 8 s) and then save; if that fails, error message (US-001 AK-5, NFR-10: at most 1 s storage + 8 s network < 10 s).
  - **Background check:** after a start from storage, when returning to the foreground (at most once every 60 s), on the `online` event (only as a trigger, never as a decision; `navigator.onLine` is not used, guard G13) and manually (US-008 AK-5).
  - **All or nothing (NFR-13):** only a completely read response text that passes `parseCatalog` is stored, in **one** IndexedDB transaction. An abort, HTTP error, format error or time limit leaves the stored and displayed version untouched and produces no error message (US-006 AK-8).
  - **The session stays stable:** a new version is stored but not displayed (US-006 AK-7); it applies the next time the app is opened (US-008 AK-1) or via “Jetzt anzeigen” (US-008 AK-3).
- **State** `src/app/catalog/` (extended in US-006, used by US-007/US-008):
  ```ts
  type SyncStatus = 'idle' | 'checking' | 'current' | 'offline' | 'failed';
  interface CatalogContextValue {
    state: CatalogState;                 // unchanged union; 'ready' gains `origin: CatalogOrigin`
    retry(): void;
    sync: { status: SyncStatus; error?: CatalogLoadError };
    pending: CatalogSnapshot | null;     // newer valid state saved (or held) during this session
    applyPending(): void;                // show pending without reload (US-008 AK-3)
    checkNow(): Promise<CheckOutcome>;   // manual check (US-008 AK-5); with pending, 'unchanged' is reported as 'updated'
  }
  ```

### 3. Headers, CSP, cache rules (ADR-0008)
- `public/_headers`: new block `/sw.js` with `Cache-Control: no-cache` (US-005 AK-7). Existing rules stay: `assets/*` one year `immutable`, `/`, `index.html`, `manifest.webmanifest`, `data/*` `no-cache`, icons one day.
- CSP (meta in `vite.config.ts` and header, still kept in step): additionally, explicitly `worker-src 'self'`. `connect-src` stays limited to our own origin via `default-src 'self'`.
- Stage 40 checks: `dist/sw.js` present ⇒ `_headers` has `/sw.js` with `no-cache`, CSP contains `worker-src 'self'`, `dist/sw.js` contains no `import`/`importScripts`; the size budget includes `sw.js` (already through the sum of all files).

### 4. Proof and tests (details in ADR-0006, addition for release 2)
- Pure functions (`src/sw/strategy.ts`, `precache.ts`, `OfflineFirstCatalogRepository` with `createMemoryCatalogStore`) as unit tests; `src/sw/sw.ts` is pure wiring and is proven by E2E (excluded from coverage measurement).
- E2E with a real service worker in **Chromium and WebKit** via a controllable test server (network “gone”, change the catalog, let it hang, abort in the middle of loading, new `sw.js`). `context.setOffline()` and `page.route()` are forbidden for offline tests, because with them Playwright WebKit also blocks requests that the service worker would answer (finding 2026-12-09).
- The iPhone manual test (Safari and home screen app, airplane mode, app switcher) is **mandatory** for US-005 to US-008.

## Consequences
- Offline start, catalog storage and app update work without a new dependency; our own code is small, but its lifecycle is error-prone → unit tests of the strategy, E2E in both engines, manual test.
- Two separate versions on the device: app (cache `wk-app-<version>`) and catalog (IndexedDB `catalog/current`). An app update never deletes the catalog; a catalog change never reloads the app.
- A new schema major version of the catalog on the server is rejected by an old app version (stays with the stored version, no message); the new app version comes via the service worker. Delivery contract: only deliver a new major version once the matching app version is in production.
- A later external catalog origin (`VITE_CATALOG_URL`) stays possible: the app loads it itself; only `connect-src` and CORS have to be adjusted (ADR-0002).
- A later native shell (ADR-0005) replaces `catalogStore` and `serviceWorker` with its own port implementations.
- Risk: iOS can remove website data; then US-006 AK-5/AK-10 apply (behavior as on the first start). Risk: a faulty service worker could hold on to an old app → the emergency exit is a new `sw.js` (every delivery generates one), plus a manual test before every Approval 2.

## Change (2026-12-10, E2E acceptance US-008)
Clarification without changing the decision:
- **Incomplete catalog (US-008 AK-6):** If the server response arrives and reading the content breaks off (e.g. loss of the wireless connection), the error type stays `network` – the first start then still shows the connection message (US-001 AK-5). The error additionally carries the marker `incomplete` (“response had arrived”). Only the manual check (`check()`) treats `network` with this marker as `failed` (“Fehler beim Aktualisieren” (Error while updating), “Erneut versuchen” (Try again)) instead of as `offline`. “No response” (network error before the headers) stays `network`/`offline`; a time limit stays `timeout`/`offline`, even in the middle of the content.
- **Detecting “app update ready” (US-008 AK-7):** The port reports “update ready” only if `navigator.serviceWorker.controller` is set, `registration.active` exists and `active` is not the new worker itself. Reason: via `clients.claim()`, WebKit sets `controller` even before the “installed” event of the very first worker; `controller` alone would trigger a notice there without a new version. The condition is checked on every `statechange`.
- **Scroll compensation (US-008 AK-2):** `html { overflow-anchor: none }` switches off native scroll anchoring in all browsers; `useScrollCompensation` compensates everywhere (default `nativeAnchoring = false`, injectable for tests) and compensates for the actual shift of the bottom edge of the notice. The boundary for “above the visible area” is the bottom edge of the sticky header (otherwise 0). Reason: Detection via `CSS.supports('overflow-anchor', 'auto')` is not reliable – WebKit (Safari 26) reports `true` but does not anchor in the app; the same behavior in all browsers is also easier to test. Known consequence: In Chromium, native anchoring is missing for changes above the visible area that the hook does not observe (e.g. when switching the language). The target platform is iOS Safari, where nothing changes.

## Change (2026-12-28, ADR-0013, US-023)
Addition without changing the rest of the decision:
- **Exclusion list of the precache:** `build-id.json` is added to `_headers`, `sw.js` and `data/**`. The build ID (`dist/build-id.json`, ADR-0013) changes with every commit. If it were in the list, the version identifier in `sw.js` would change with every commit, and every delivery would trigger an update notice (US-008, US-023/AK-9). Implemented in `src/sw/precache.ts` (`isExcluded`), independent of the order of the build plugins. The service worker always passes `/build-id.json` through to the network, also when it is opened directly in the browser (`classify` → `passthrough` as for `sw.js`; corrected after review, 2026-12-28). Stage 40 checks that `dist/sw.js` does not contain `build-id.json`.
