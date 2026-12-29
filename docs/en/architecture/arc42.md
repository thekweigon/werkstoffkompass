# Architecture documentation (arc42, compact)

> English version of [`docs/architecture/arc42.md`](../../architecture/arc42.md). The German file is the source.

As of: 2026-12-10, release 1 (US-001 to US-004) and **planning of release 2** (F-03 offline, F-04 equivalents, F-05 robustness, French check; US-005 to US-017 without US-011). ADRs 0001–0007 were accepted with Approval 1 on 2026-12-09, ADR-0008 implements the PO's hosting decision. ADR-0009 and the “Release 2” changes in ADRs 0001–0006 and 0008 were **accepted** with Approval 1 for release 2 on 2026-12-10; the parts of this document marked “Release 2” describe the planned state.

## 1. Introduction and goals
See `docs/vision.md` and `docs/quality-goals.md`. Top 3 quality goals: (1) functional suitability – all acceptance criteria (AKs) tested automatically, (2) maintainability – modular, coverage ≥ 80%, lint without errors, (3) security – no known vulnerabilities high/critical.

## 2. Constraints
| Constraint | Consequence |
|---|---|
| iOS focus, PWA via Safari/home screen; release 1 online only, from release 2 also offline (F-03) | Web app, test with WebKit; from release 2 our own service worker for the app shell and catalog in IndexedDB (ADR-0009); no background synchronization while the app is closed |
| Catalog separate from the app version, all or nothing (PO decision, NFR-13) | The catalog is loaded, checked (`parseCatalog`, US-015) and saved atomically by the app; the service worker does not intercept `data/**` |
| No server of our own, no accounts and no personal data in the app; access protection of the hosting provider in front (ADR-0012, permanent, PO decision, 2026-12-21) | static files; catalog as JSON with the app; only the access protection at the hosting provider processes email addresses and access logs (NFR-04) |
| License-free demo data (30–60 materials: steels, stainless steels, aluminum) | Sources in the catalog and in `docs/data/katalog-quellen.md` |
| DE (source) + FR, WCAG 2.2 AA | Text catalogs, `lang` attribute, axe check, touch targets ≥ 44 px |
| Release 1 in at most 2 days | Tech radar standard, minimal dependencies |
| Design free, iOS style, dark mode mandatory (vision, “Design”) | Design variables in `src/styles/theme.css`, `prefers-color-scheme`, a11y check in both modes (ADR-0007) |
| Hosting: Cloudflare Pages under `*.pages.dev` (ADR-0008), access permanently only for invited people via Cloudflare Access (ADR-0012, PO decision, 2026-12-21) | Hash routing and relative paths: runs on any static hosting (ADR-0004) |

## 3. Context
```mermaid
flowchart LR
  FA["Skilled worker<br/>(iPhone, Safari / home screen)"] -->|operates, VoiceOver| WK["Material Compass (PWA)"]
  WK -->|HTTPS GET index.html, JS, CSS, data/catalog.json| HO["Cloudflare Pages<br/>(*.pages.dev, ADR-0008)"]
  QU["Public sources<br/>(demo data)"] -. editorial, one-time .-> KAT["Catalog file + schema v1"]
  KAT -->|Build/deploy| HO
  AM["Partner application (later)"] -. shared catalog contract .-> KAT
  MG["Measuring device (later, native shell)"] -. Bluetooth .-> WK
```
Release 1 has exactly one neighbor at runtime: the static hosting. Dashed: later extensions.

**From release 2:** The hosting remains the only neighbor but is no longer needed all the time. Two separate versions are held on the device: the app shell in Cache Storage (`wk-app-<version>`, managed by the service worker) and the last checked catalog in IndexedDB (`werkstoffkompass/catalog/current`, managed by the app). Without a network, the app starts from these versions; with a network, it checks for new versions in the background.

## 4. Solution strategy
| Goal / requirement | Approach | ADR |
|---|---|---|
| PWA, fast, small attack surface | React + Vite + TS + Tailwind; runtime only `react`/`react-dom`; our own router and our own i18n | 0001 |
| Replaceable catalog, contract for later extensions | JSON + JSON Schema v1, loading via `CatalogRepository`, parser at runtime, ajv in the check chain | 0002 |
| DE/FR, further languages without code | Text catalogs per language and namespace, registry from `meta.json`, one format module, lock for outdated translations | 0003 |
| Deep links on static hosting, going back keeps the state | Hash routing, search/filters in the address, scroll position in memory | 0004 |
| Extensible to offline, device functions, native shell | Platform ports in `src/platform/`, framework-free business logic | 0005 |
| iOS style, dark mode, central colors/fonts | semantic CSS variables + Tailwind `@theme`, guard G10 | 0007 |
| Measurable quality goals | Check chain `scripts/check.d/` (stages 10–70), WebKit in CI | 0006 |
| Offline start, catalog separate from the app, all or nothing (release 2) | our own service worker (app shell, cache first), catalog in IndexedDB via a port, content comparison, check before saving, notices instead of forced reloading | 0009 |
| Runtime check like the check chain (release 2) | Integrity rules in `parseCatalog` and stage 26 with shared rule identifiers and fixtures | 0002 (change R2) |
| Offline verifiable in WebKit (release 2) | controllable test server instead of `setOffline`, manual test on the iPhone mandatory | 0006 (change R2) |

## 5. Building block view
```mermaid
flowchart TB
  subgraph app["src/app – shell"]
    SHELL["AppShell<br/>(header, language switcher, content)"]
    ROUTER["router/<br/>parseRoute, formatRoute, useRoute, navigate"]
    STATE["CatalogProvider / useCatalogState<br/>(loading | error | empty | ready)"]
  end
  subgraph features["src/features – views"]
    OV["overview/<br/>list, loading/error/empty state"]
    SE["search/<br/>search field, group/element filter, number of results"]
    DE["detail/<br/>metadata, element table, source, not found"]
    LA["language/<br/>language switcher"]
  end
  subgraph domain["src/domain – business logic (framework-free)"]
    TYPES["catalog.ts (types)"]
    SORT["sort.ts"]
    SEARCH["search.ts / filter.ts"]
    COMP["composition.ts"]
  end
  subgraph catalog["src/catalog – data access (framework-free)"]
    REPO["CatalogRepository<br/>HttpCatalogRepository"]
    PARSE["parseCatalog"]
  end
  subgraph i18n["src/i18n"]
    REG["registry, translate, I18nProvider"]
    FMT["format.ts (only format module)"]
    LOC["locales/&lt;lang&gt;/*.json, locks/"]
  end
  THEME["src/styles/theme.css<br/>design variables light/dark"]
  PLAT["src/platform<br/>preferences, environment"]
  DATA[("public/data/catalog.json<br/>schemas/catalog/v1/")]

  SHELL --> ROUTER & STATE & LA
  ROUTER --> OV & DE
  OV --> SE
  OV & SE & DE --> domain
  OV & SE & DE & LA --> REG & FMT
  STATE --> REPO --> PARSE --> TYPES
  REPO -->|fetch| DATA
  REG --> LOC
  REG --> PLAT
  features -.-> THEME
```
| Building block | Responsibility | Must not contain |
|---|---|---|
| `src/domain/` | Types, sorting (group order from the catalog, then material number in natural sort order), search (normalization: ignore upper/lower case, spaces, `.`, `-`), filters (AND), classification of the content | React, browser APIs, texts |
| `src/catalog/` | Load the catalog (time limit 8 s), check it, types of errors | React, UI texts |
| `src/i18n/` | Language registry, `t`, language selection, `html lang`, number format | Business logic |
| `src/platform/` | Access to `localStorage`, `navigator.language`, standalone detection | Business logic |
| `src/app/` | Shell, routing, catalog state | Business rules |
| `src/features/` | Views, accessibility | direct browser APIs, `fetch`, formatting |

### 5.1 Building blocks from release 2 (planned)
```mermaid
flowchart TB
  subgraph app["src/app"]
    STATE2["CatalogProvider<br/>state, sync, pending, applyPending, checkNow"]
    TITLE["title/<br/>titleFor(route, state, t)"]
    UPD["AppUpdateProvider<br/>(app version ready?)"]
  end
  subgraph features["src/features"]
    STL["status/OverviewStatus<br/>catalog version, offline notice, check"]
    NOT["updates/UpdateNotices<br/>new version / new catalog version"]
    EQ["detail/Equivalents<br/>equivalents, references"]
    SYS["search/SystemFilter"]
  end
  subgraph catalog["src/catalog"]
    OFF["OfflineFirstCatalogRepository<br/>open, load, check"]
    HTTP["HttpCatalogRepository<br/>fetchCatalog (text + catalog)"]
    PARSE2["parseCatalog<br/>structure + integrity rules"]
  end
  subgraph platform["src/platform"]
    STORE["catalogStore<br/>(IndexedDB)"]
    SWP["serviceWorker<br/>register, onUpdateReady, applyUpdate"]
    LIFE["lifecycle<br/>onResume, onOnline"]
    DOCT["documentTitle"]
  end
  subgraph sw["src/sw → dist/sw.js"]
    SWC["sw.ts + strategy.ts + precache.ts<br/>app shell cache first"]
  end
  DOMAIN2["src/domain<br/>designations.ts, filter.ts (system)"]
  STATE2 --> OFF --> HTTP --> PARSE2
  OFF --> STORE
  STATE2 --> LIFE
  UPD --> SWP -. postMessage SKIP_WAITING .-> SWC
  STL & NOT --> STATE2
  NOT --> UPD
  TITLE --> DOCT
  EQ & SYS --> DOMAIN2
```
| Building block (new/changed) | Responsibility | Must not do or contain |
|---|---|---|
| `src/sw/` | Keep the app shell available and deliver it, delete old app caches, respond to `SKIP_WAITING`; navigation `./?login` network first with fallback to the shell and a subsequent `registration.update()`; never serve paths under `cdn-cgi/` from storage (US-020) | intercept the catalog, import from other folders (G12), intercept third-party origins or non-GET requests |
| `src/catalog/offlineCatalogRepository.ts` | saved version first, background check, content comparison, save only what has been checked | React, browser APIs except `fetch` (via `HttpCatalogRepository`) |
| `src/platform/catalogStore.ts` | IndexedDB with a time limit, atomic writing, never throws | Checking logic |
| `src/platform/serviceWorker.ts` | Registration after `load`, update detection, reloading after `controllerchange` | User interface |
| `src/app/title/` | Page title per route and state (US-014) | Texts in the code |
| `src/i18n/catalogText.ts` | Fallback for catalog texts language → German → identifier, with `lang` (US-016) | User interface texts |
| `src/domain/designations.ts` | Group equivalents by system, find materials with the same designation (US-009) | React, texts |

## 6. Runtime view

### 6.1 App start and loading the catalog (US-001 AK-1, AK-5, AK-7, AK-8; NFR-10)
```mermaid
sequenceDiagram
  actor U as Skilled worker
  participant S as AppShell
  participant I as I18nProvider
  participant C as CatalogProvider
  participant R as HttpCatalogRepository
  participant H as Hosting
  U->>S: Open the app (#/ or #/material/id)
  S->>I: Determine language (saved → device fr* → de), set html lang
  S->>C: Request catalog
  C-->>U: Loading notice (aria-live)
  C->>R: load()
  R->>H: GET ./data/catalog.json (time limit 8 s)
  alt Success and valid
    H-->>R: JSON
    R-->>C: Catalog (parseCatalog)
    C-->>U: Sorted list or detail, or “Katalog ist leer” (Catalog is empty)
  else Network error, HTTP error, time limit, format error
    R-->>C: CatalogLoadError
    C-->>U: Error message + “Erneut versuchen” (Try again)
    U->>C: Try again
    C->>R: load()
  end
```

### 6.2 Searching, filtering, opening a detail and going back (US-002, US-003 AK-4)
```mermaid
sequenceDiagram
  actor U as Skilled worker
  participant O as Overview
  participant RT as Router
  participant D as Domain (search/filter/sort)
  participant DV as Detail view
  U->>O: Search term / group / element
  O->>RT: navigate(overview{q,group,element}, replace)
  O->>D: applyQuery(materials, query)
  D-->>O: Results (≤ 100 ms, NFR-06)
  O-->>U: List + number of results (aria-live)
  U->>O: Tap an entry
  O->>RT: Save scroll position, navigate(detail{id}) (push)
  RT-->>DV: Route detail
  DV-->>U: Metadata, element table, source, demo data notice
  U->>DV: Back (app button or gesture)
  DV->>RT: history.back()
  RT-->>O: Route overview with query from the address
  O-->>U: same search/filters, scroll position restored
```

### 6.3 Switching the language (US-004 AK-2, AK-5, AK-7, AK-8)
```mermaid
sequenceDiagram
  actor U as Skilled worker
  participant L as Language switcher
  participant I as I18nProvider
  participant P as PreferenceStore
  U->>L: Choose Français
  L->>I: setLanguage('fr')
  I->>P: set('lang','fr') (errors are ignored)
  I->>I: document.documentElement.lang = 'fr'
  I-->>U: all texts and numbers rendered again, without reloading
```

### 6.4 Offline start (release 2; US-005, US-006 AK-1–AK-6, AK-10, AK-11; NFR-12)
Replaces 6.1 from release 2; without a saved version, the app behaves as in 6.1.
```mermaid
sequenceDiagram
  actor U as Skilled worker
  participant B as Browser / home screen app
  participant W as Service Worker
  participant C as CatalogProvider
  participant O as OfflineFirstCatalogRepository
  participant S as catalogStore (IndexedDB)
  participant H as Hosting
  U->>B: Open the app (#/ or #/material/id), network is missing or hangs
  B->>W: Navigation
  W-->>B: App shell from cache wk-app-<version> (cache first)
  B->>C: Start
  C->>O: open()
  O->>S: read() (time limit 1 s)
  alt valid version saved
    S-->>O: text
    O->>O: parseCatalog(text)
    O-->>C: Snapshot origin=stored
    C-->>U: List or detail in ≤ 3 s
    C->>O: check() in the background (see 6.5)
  else nothing saved, damaged or unknown major version
    O->>S: clear() (if damaged)
    O->>H: GET ./data/catalog.json (time limit 8 s)
    alt Success and valid
      H-->>O: Text
      O->>S: write() (errors ignored, AK-10)
      O-->>C: Snapshot origin=network
      C-->>U: List
    else Network error, time limit, HTTP error, format error
      O-->>C: CatalogLoadError
      C-->>U: Error message + “Erneut versuchen” (≤ 10 s, NFR-10)
    end
  end
  Note over B,W: Without a service worker (private mode, AK-3), the browser loads the shell from the network; without a network, the browser error page then appears.
```

### 6.5 Updating the catalog in the background and adopting it (US-006 AK-7–AK-9, US-007, US-008 AK-1–AK-6; NFR-13)
```mermaid
sequenceDiagram
  actor U as Skilled worker
  participant C as CatalogProvider
  participant O as OfflineFirstCatalogRepository
  participant S as catalogStore
  participant H as Hosting
  Note over C: Trigger: start from storage, app in the foreground again (≤ 1× per 60 s), event “online”, “Auf Aktualisierung prüfen” (Check for updates)
  C->>C: sync=checking
  C->>O: check()
  O->>H: GET ./data/catalog.json (cache: no-cache, time limit 8 s)
  alt Network error or time limit
    O-->>C: offline
    C-->>U: Status line “Offline – gespeicherter Stand” (Offline – saved version) (aria-live polite)
  else HTTP error, abort in the body, format error, different major version
    O-->>C: failed (storage unchanged)
    C-->>U: nothing (background) or “Fehler beim Aktualisieren” (Error while updating) + “Erneut versuchen” (manual)
  else Text same as saved text
    O-->>C: unchanged
    C-->>U: no notice; manual “Katalog ist aktuell” (Catalog is up to date)
  else valid and different
    O->>S: write() in one transaction
    O-->>C: updated(snapshot)
    C->>C: pending=snapshot (displayed version stays)
    C-->>U: “Neuer Katalogstand verfügbar” (New catalog version available) + “Jetzt anzeigen” (Show now)
    U->>C: Show now
    C->>C: state=pending, reset filter values without a match
    C-->>U: new version without reloading; search stays
  end
  Note over U,C: Without any action, the saved new version applies the next time the app is opened (6.4).
```

### 6.6 New app version (US-005 AK-4, US-008 AK-7–AK-9)
```mermaid
sequenceDiagram
  actor U as Skilled worker
  participant A as App (serviceWorker port)
  participant W1 as Service Worker old (active)
  participant W2 as Service Worker new
  participant H as Hosting
  A->>H: registration.update() or navigation checks sw.js (no-cache)
  H-->>A: sw.js with new version identifier
  A->>W2: install: load app shell into wk-app-<neu>
  W2-->>A: waiting (W1 stays in control)
  A-->>U: “Neue Version verfügbar” (New version available) + “Jetzt neu laden” (Reload now)
  alt User chooses “Jetzt neu laden”
    U->>A: Reload now
    A->>W2: postMessage SKIP_WAITING
    W2->>W2: activate: delete old caches wk-app-*, clients.claim()
    W2-->>A: controllerchange
    A->>A: reload once (language is kept via PreferenceStore)
  else User keeps working
    Note over U,W1: no automatic update
    U->>A: Close the app completely and open it again
    W2->>W2: activate (no instance of W1 open anymore)
    W2-->>U: new version runs
  end
```

### 6.7 Detecting that sign-in is required (US-020, ADR-0012; implemented, plan `docs/plan/US-020.md`)
The access protection (Cloudflare Access) sits in front of the hosting. The catalog is loaded with `redirect: 'manual'`; a redirect (`opaqueredirect`), 401/403 or an HTML response count as `auth` and are never saved. “Anmelden” (Sign in) is a link to `./?login`, the only navigation that the service worker answers network first (fallback without a network or after 8 s: app shell from the cache). The worker never answers paths under `cdn-cgi/` (e.g. the return path `/cdn-cgi/access/authorized`, which sets the session cookie) from storage. After a successful login navigation, it triggers `registration.update()` because WebKit does not repeat the update check on this navigation. As a result, a window with mixed versions can arise after the sign-in: the notice “Neue Version verfügbar” can appear although the new code is already running.
```mermaid
sequenceDiagram
  actor U as Skilled worker
  participant C as CatalogProvider
  participant O as OfflineFirstCatalogRepository
  participant W as Service Worker
  participant Z as Access protection (Access)
  participant H as Hosting
  C->>O: check()
  O->>Z: GET ./data/catalog.json (redirect: manual, time limit 8 s)
  alt Session expired: 302, 401/403 or HTML
    Z-->>O: Redirect or response without a catalog
    O-->>C: auth (storage unchanged)
    C-->>U: “Anmeldung nötig – gespeicherter Stand” (Sign-in required – saved version) + link “Anmelden” (aria-live polite)
  else no network
    O-->>C: offline (as in 6.5)
  end
  U->>W: Navigation ./?login
  alt Network available
    W->>Z: fetch (network first)
    Z-->>U: 302 to sign-in page (third-party origin), one-time code
    Z-->>U: Redirect back to ./?login with session cookie
    U->>H: index.html, sw.js check (new version → 6.6)
    C->>C: Remove marker ?login, start from storage, check() → current version (6.5)
  else no network or > 8 s
    W-->>U: App shell from the cache
    C-->>U: “Offline – gespeicherter Stand”
  end
```
Without a saved catalog, the overview or detail view shows the message “Anmeldung nötig” (Sign-in required) with “Anmelden” instead of “Keine Verbindung” (No connection) (US-020 AK-4).

## 7. Deployment view
| Environment | Delivery | Purpose |
|---|---|---|
| Local / agent container | `npm run dev`, `vite preview` (port 4173) | Development, E2E (Chromium; WebKit is missing in the container) |
| CI (GitHub Actions) | Node from `.nvmrc`, `npm ci`, `scripts/check.sh` with `REQUIRE_CATALOG=1`, `E2E_REQUIRE_WEBKIT=1` | Evidence for all gates; does not deploy |
| Preview (Cloudflare Pages) | Build per pull request/branch (`npm run build` → `dist`), preview address behind Cloudflare Access (ADR-0012) | Visual check before Approval 2 |
| Production (Cloudflare Pages) | Build from `main` after the merge of the release PR, `https://<projekt>.pages.dev` (ADR-0008); in front of it the access protection Cloudflare Access for production and previews (ADR-0012, one-time PIN by email, permanent) | Use on the iPhone |

`dist/` contains `index.html`, hashed JS/CSS, `manifest.webmanifest`, icons, `data/catalog.json` and `_headers` (security and cache headers for Cloudflare Pages; stage 40 checks that the CSP matches the meta CSP). All paths are relative (`base: './'`), so they are independent of the hosting path. HTTPS is a prerequisite for the home screen app.

From US-023 additionally `dist/build-id.json` (build ID: commit, version, changed yes/no; not precached, ADR-0013, section 7.2).

From release 2 additionally `dist/sw.js` (unhashed, root, `Cache-Control: no-cache`) with an embedded list of the files to be kept available and a version identifier. On the device: Cache Storage `wk-app-<version>` (app shell) and IndexedDB `werkstoffkompass` (catalog). Every preview address is a separate origin with its own storage. E2E offline tests run against a test server of our own (`e2e/support/app-server.ts`) that delivers `dist/` with the headers from `dist/_headers`.

### 7.1 Delivery via GitHub Actions (ADR-0010, accepted 2026-12-10; US-018 deferred, project closure 2026-12-29)
> **Accepted, not implemented yet.** Approval 1 by the PO on 2026-12-10; applies after implementation (plan `docs/plan/hosting-actions.md`, story US-018). Until then, the table above describes the target state according to ADR-0008; in fact, Cloudflare has not been delivering since the Git connection failed.

| Environment | Delivery (proposed) | Purpose |
|---|---|---|
| CI (GitHub Actions), job `quality-gate` | on every push to any branch: `npm ci`, `scripts/check.sh`, `scripts/trace.sh`; uploads the checked `dist/` as an artifact | Evidence for all gates |
| CI, job `deploy` | only after a green `quality-gate`, only in our own repository; `npm ci --prefix scripts/deploy` (exact Wrangler version), `wrangler pages deploy dist --branch <branch>`, then a smoke test (headers, `sw.js`, catalog) | Delivery of exactly the tested build |
| Preview (Cloudflare Pages, Direct Upload) | Push to a non-`main` branch → `https://<branch-kurz>.<projekt>.pages.dev` (address in the job summary) | Visual check, manual test on the iPhone |
| Production (Cloudflare Pages, Direct Upload) | Push to `main` (merge of the release PR) → `https://<projekt>.pages.dev` | Use on the iPhone |

```mermaid
flowchart LR
  Dev["Push to branch"] --> QG["Job quality-gate<br/>scripts/check.sh"]
  QG -- green --> ART[("Artifact dist/")]
  QG -- red --> STOP["no delivery"]
  ART --> DEP["Job deploy<br/>Wrangler + secrets<br/>CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID"]
  DEP -- "--branch main" --> PROD["Production<br/><projekt>.pages.dev"]
  DEP -- "--branch other" --> PREV["Preview<br/>&lt;branch&gt;.<projekt>.pages.dev"]
  DEP --> SMOKE["Smoke test<br/>CSP, X-Frame-Options, sw.js, catalog"]
```

Unchanged: content of `dist/` including `_headers`, hash routing, cache rules. New: an API key with an expiration date (only “Cloudflare Pages – Edit”) as a repository secret, only in the delivery step.

#### 7.1.1 Interim solution: delivery from the cloud working environment (ADR-0011, accepted 2026-12-10)
> **Accepted (Approval 1 by the PO, 2026-12-10).** Applies only as long as GitHub Actions do not run (finding of 2026-12-10). Ends at the latest with the first successful delivery via Actions; then 7.1 applies again.

In the cloud session, the supervisor runs `scripts/deploy/gate.sh` (complete check chain as in CI, gate log per tree hash with a checksum of `dist/`). It then calls `scripts/deploy/deploy-local.sh --branch <branch>`. The script checks for a clean tree, the log, `dist/` and `HEAD == origin/<branch>` and then uses the same `deploy.sh` and `smoke.sh` as the workflow. The environment's proxy inserts the API key as a network secret for `api.cloudflare.com`; the agent and the repository do not see it. Preview: working branch, same alias address. Production: after the merge (Approval 2) and additionally only after explicit confirmation by the PO in the chat, with `--branch main`.

```mermaid
flowchart LR
  S["Cloud session<br/>state pushed"] --> G["gate.sh<br/>check.sh + trace.sh"]
  G -- green --> P[("Gate log<br/>tree hash, checksum dist/")]
  G -- red --> X["no delivery"]
  P --> L["deploy-local.sh<br/>tree, log, dist/, origin"]
  L --> D["deploy.sh + smoke.sh<br/>(shared with workflow)"]
  D -- "proxy inserts key" --> CF["api.cloudflare.com"]
  CF --> PREV["Preview working branch"]
  CF -- "only after confirmation by PO" --> PROD["Production main"]
```

### 7.2 Delivery from the Mac: only matching builds (ADR-0013, accepted 2026-12-28, implemented as US-023)
As long as GitHub Actions are paused, the PO delivers from the Mac after the merge into `main` (Approval 2), step by step according to `docs/manual/auslieferung-mac.md`. This is at the same time the only documented emergency path without Actions (replaces `wrangler login` with a direct `wrangler pages deploy` from ADR-0010). `deploy.sh` never builds itself. It checks the finished build in `dist/` against the checked-out state and, for production, additionally against `main` from GitHub. The same checks apply in the job `deploy` (GitHub Actions); there `GITHUB_SHA = HEAD` replaces the comparison with GitHub.

| Building block | Task |
|---|---|
| `scripts/deploy/build-id.mjs` | the only module for the format and check of the build ID (`formatBuildId`, `parseBuildId`, `readGitState`), Node built-ins only; used by the build plugin and by `deploy.sh` |
| Build plugin in `vite.config.ts` | writes `dist/build-id.json` during `npm run build` (`{"commit":…,"version":…,"dirty":…}`, without timestamp, path or names); never fails because Git is missing (`commit: null`) |
| `src/sw/precache.ts` | excludes `build-id.json` from the list of precached files; the version identifier in `sw.js` stays the same as long as no app file changes (ADR-0009, change of 2026-12-28) |
| `scripts/deploy/deploy.sh` + `deploy-lib.mjs` | checks before every call of Wrangler (diagram), summary “state, target, comparison”, `--commit-hash` = checked `HEAD` |
| `docs/manual/auslieferung-mac.md` | manual in eight fixed sections; stage 29 checks the structure, the mandatory commands and that neither a key nor a real repository address is in it |

Setting: `DEPLOY_MAIN_URL` as an environment variable on the Mac (once in `~/.zshrc`, SSH address of the repository on GitHub). The repository only contains the placeholder `git@github.com:<owner>/<repo>.git`. If the variable is missing, production aborts; previews do not need it.

```mermaid
flowchart LR
  GH[("GitHub<br/>main")] -- "git pull --ff-only<br/>$DEPLOY_MAIN_URL main" --> K["Clone on the Mac"]
  MIR[("local mirror<br/>(arrives with a delay)")] -. "not for the delivery" .-> K
  K -- "npm run build" --> D[("dist/ with<br/>build-id.json")]
  D --> S["scripts/deploy/deploy.sh<br/>checks without an emergency exit"]
  GH -- "git ls-remote<br/>refs/heads/main" --> S
  S -- "everything matches" --> CF["Cloudflare Pages<br/>Direct Upload"]
  S -- "deviation" --> X["Abort,<br/>nothing uploaded"]
```

Runtime view of the checks in `deploy.sh` (messages M1 to M8 and summary Z according to plan `docs/plan/US-023.md`, section 4):

```mermaid
flowchart TD
  S["deploy.sh"] --> A{"Secrets, DEPLOY_BRANCH,<br/>Wrangler, dist/index.html"}
  A -- missing --> X1["Abort (as in US-018)"]
  A --> G{"git present and<br/>project folder = repository root?"}
  G -- no --> X2["Abort M3: not a Git repository"]
  G --> H{"HEAD = 40 hex?"}
  H -- no/error --> X3["Abort M3b"]
  H --> B{"dist/build-id.json valid?"}
  B -- no --> X4["Abort M2: npm run build"]
  B --> N{"commit = null?"}
  N -- yes --> X5["Abort M3c: build without Git"]
  N --> C{"commit = HEAD?"}
  C -- no --> X6["Abort M1: both commits, npm run build"]
  C --> D{"Working copy changed<br/>or dirty in the build?"}
  D -- yes, production --> X7["Abort M4"]
  D -- yes, preview --> W["Warning M4, continue"]
  D -- no --> P
  W --> P{"Production?"}
  P -- no --> U
  P -- yes --> Q{"GITHUB_ACTIONS=true?"}
  Q -- yes --> R{"GITHUB_SHA = HEAD?"}
  R -- no --> X8["Abort M8"]
  R -- yes --> U
  Q -- no --> M{"DEPLOY_MAIN_URL set?"}
  M -- no --> X9["Abort M5"]
  M --> L{"git ls-remote --exit-code URL refs/heads/main"}
  L -- error/empty/no hash --> X10["Abort M6"]
  L --> E{"Hash = HEAD?"}
  E -- no --> X11["Abort M7: both commits"]
  E -- yes --> U["Summary: commit, version, target, comparison"]
  U --> V["existing procedure: create_project, subdomain,<br/>pages deploy --commit-hash HEAD"]
```

A failing Git command never counts as passed (US-019); `deploy.sh` stays compatible with bash 3.2 and BSD tools (stage 16). Check chain: stage 29 (self-tests of `deploy.sh` in temporary repositories with a local bare remote, check of the manual), stage 40 (`dist/build-id.json` valid, `sw.js` without `build-id.json`).

## 8. Cross-cutting concepts
- **Error handling:** `CatalogLoadError` with a type (`network`, `http`, `timeout`, `format`); the same error view in overview and detail (US-003 AK-9); a React error boundary in the shell shows a general error message with reloading.
- **Logging:** no remote logging (no server of our own, no personal data in the app; the access protection in front logs at the hosting provider, NFR-04); errors only to the browser console.
- **Security:** no secrets; Content Security Policy via `<meta>` (`default-src 'self'`, `base-uri 'self'`, no inline scripts) and as an HTTP header from `public/_headers` with, among others, `frame-ancestors 'none'` in addition (ADR-0008); no `dangerouslySetInnerHTML`/`eval` (guard G6); dependency scan (stage 60).
- **Multiple languages:** ADR-0003; texts only in `src/i18n/locales/`, numbers only via `format.ts`, `html lang` per language.
- **Design:** iOS style, system font, colors/fonts only as tokens from `src/styles/theme.css`; light/dark according to the system setting (ADR-0007).
- **Accessibility:** semantic HTML (list with a link per entry, `table` with `th scope`, native `select`/`input type=search` with visible labels), `aria-live` for the loading notice and the number of results, focus on the page heading after a route change, touch targets ≥ 44 × 44 px with ≥ 8 px spacing, contrast ≥ 4.5:1 in light and dark mode, safe area margins.
- **Configuration:** `VITE_CATALOG_URL` (optional), example in `.env.example`.
- **Tests:** derive expectations from the catalog and fixtures (number, groups, elements), never hard-code them; fixtures in `src/test/fixtures/`.
- **Offline and updating (release 2, ADR-0009):** app version and catalog version are separate; never reload automatically; a new catalog applies only after “Jetzt anzeigen” or the next time the app is opened; only checked catalogs are saved. “Offline” means: the last catalog check failed because of the connection (no `navigator.onLine`, guard G13).
- **Catalog texts (release 2, US-016):** `catalogText` with the fallback language → German → identifier/symbol and `lang` on the element; never a technical key in the user interface.
- **Page titles (release 2, US-014):** centrally from route and state, namespace `title`.
- **Data quality (release 2, US-015):** integrity rules in parallel in `parseCatalog` and stage 26 (rule identifiers, `invalid-rule-*`), delivery rules only in stage 26 (`delivery-invalid-*`).

## 9. Architecture decisions
| ADR | Title | Status |
|---|---|---|
| [0001](adr/0001-plattform-und-stack.md) | Platform and stack | angenommen (accepted) |
| [0002](adr/0002-katalogformat-und-datenzugriff.md) | Catalog format, schema validation, data access | angenommen |
| [0003](adr/0003-mehrsprachigkeit.md) | Multiple languages | angenommen |
| [0004](adr/0004-routing-statisches-hosting.md) | Routing on static hosting | angenommen |
| [0005](adr/0005-erweiterungspfad-nativ.md) | Native extension path | angenommen |
| [0006](adr/0006-pruefkette-und-testbrowser.md) | Check chain and test browsers | angenommen |
| [0007](adr/0007-gestaltung-design-tokens-dunkelmodus.md) | Design, design variables, dark mode | angenommen |
| [0008](adr/0008-hosting-cloudflare-pages.md) | Hosting on Cloudflare Pages | angenommen |
| [0009](adr/0009-offline-und-aktualisierung.md) | Offline use and updating | angenommen (exclusion list extended by `build-id.json` by 0013) |
| [0010](adr/0010-auslieferung-per-github-actions.md) | Delivery to Cloudflare Pages via GitHub Actions and Wrangler | **angenommen** (Approval 1 PO, 2026-12-10; replaces the delivery path from 0008; Wrangler options and emergency path replaced by 0013) |
| [0011](adr/0011-ueberbrueckung-auslieferung-aus-cloud-umgebung.md) | Interim solution: delivery from the cloud working environment via Wrangler (Direct Upload) | angenommen (supplements 0010 as long as GitHub Actions do not run) |
| [0012](adr/0012-zugangsschutz-cloudflare-access.md) | Access protection via Cloudflare Access (login with a one-time code by email) | **angenommen** (Approval 1 PO, 2026-12-15; replaces “publicly accessible” in 0008) |
| [0013](adr/0013-auslieferung-build-kennung-und-abgleich-main.md) | Delivery of matching builds only: build ID and comparison with `main` from GitHub | **angenommen** (Approval 1 PO, 2026-12-28; supplements 0010 and 0009; US-023) |

“Release 2” changes (each as a separate section at the end, status accepted with Approval 1 on 2026-12-10): 0001 (service worker), 0002 (runtime check, delivery vs. integrity rules), 0003 (fallback for catalog texts, date, title, French check), 0004 (`system`, page title), 0005 (new ports), 0006 (WebKit and service worker, new stages), 0008 (`/sw.js`, `worker-src`).

## 10. Quality requirements (scenarios)
| Quality goal | Scenario | Evidence |
|---|---|---|
| 1 Functional suitability | Every AK of US-001…US-004 has a test with `US-xxx/AK-n` | `scripts/trace.sh` (stage 70) |
| 2 Maintainability | A developer adds Italian only through `locales/it/*.json` + lock; the check chain shows missing keys | Stage 25, test with a dummy language (NFR-11) |
| 2 Maintainability | The catalog is later delivered by a server; only a new `CatalogRepository` implementation is created | Guards G2/G5, ADR-0002 |
| 3 Security | A dependency gets a critical vulnerability; the gate turns red | Stage 60 |
| Efficiency | First load over 1.6 Mbit/s / 150 ms shows the list in ≤ 3 s; bundle ≤ 500 KB gzip | Stage 40, E2E loading test |
| Reliability | Catalog request hangs; the error message appears after 8 s | Unit test with fake timers, E2E with a blocked route |
| Reliability (R2, NFR-12) | After the app has been opened once with a network, the network is disconnected; reloading and a deep link show the list or the detail in ≤ 3 s | E2E with the test server (network “down”) in Chromium and WebKit, manual test on the iPhone in airplane mode |
| Reliability (R2, NFR-13) | The server aborts in the middle of loading, delivers HTTP 500 or an invalid catalog; the saved and the displayed version remain unchanged | Unit tests `OfflineFirstCatalogRepository`, E2E with catalog modes of the test server |
| Maintainability (R2, NFR-14) | A new data rule is added to the delivery contract; without an `invalid-rule-*` fixture and a parser rule, the check chain turns red | Self-test `DATA_RULES`, unit test of all `invalid-*.json` |
| Security (R2) | A workflow file refers to `actions/checkout@v4`; the check chain turns red | Stage 28 |

## 11. Risks and technical debt
| Risk | Countermeasure |
|---|---|
| WebKit not available in the container; Safari peculiarities are noticed late | WebKit mandatory in CI, manual test on the iPhone before the release (ADR-0006); since the end of release 1, WebKit also runs locally, gate “WebKit before every push” |
| (R2) A faulty service worker holds on to an old app or delivers mixed versions | small, unit-tested strategy; version identifier from the content; old caches are deleted on activation; every delivery creates a new `sw.js`; E2E for version changes; manual test on the iPhone per offline story |
| (R2) Playwright WebKit ≠ iOS Safari (home screen lifecycle, data deletion by iOS) | manual test on the iPhone mandatory for US-005 to US-008; AKs for “no saved version” (US-006 AK-5, AK-10) |
| (R2) IndexedDB hangs or is blocked (Safari, private mode) | time limit 1 s, port never throws, fallback to loading from the server |
| (R2) New major schema version on the server with an old app | the old app stays with the saved version; delivery contract: deliver a major version only after a matching app version |
| (R2) Vite 8 does not bundle the worker as a standalone file | stage 40 checks “no import”; alternative: a second build run (ADR-0009) |
| (R2) Cloudflare redirect `/index.html` → `/` | keep the shell available as `./` (ADR-0008, change R2) |
| (Proposal ADR-0010) Git integration of Cloudflare Pages failed – no delivery | Delivery via GitHub Actions and Wrangler with a minimal key that has an expiration date; fallback: delivery by hand by the PO (plan `hosting-actions.md`) |
| (Proposal ADR-0011) GitHub Actions do not start; interim solution from the cloud session: key usable via the proxy by all processes of the environment; the proxy could replace the upload JWT | separate, minimal, short-lived key; gate log per tree hash; production only after confirmation by the PO; spike S1/S2 before the implementation; fallback R1 (the PO's Mac) or waiting; ends with the first successful Actions delivery |
| (ADR-0013) `DEPLOY_MAIN_URL` points to a wrong source (e.g. the delayed mirror); the comparison with `main` then confirms an outdated state | manual with a warning at the setup; `deploy.sh` names the address used before the upload (summary Z); manual test by the PO. No restriction to `github.com`, because it would require a test bypass in the script |
| (ADR-0013) Whoever sets `GITHUB_ACTIONS=true` on the Mac skips the comparison with `main` from GitHub | the build still has to match `HEAD` and `GITHUB_SHA`; the manual does not mention this route; review |
| (ADR-0013) A real bash 3.2 runs only on the Mac; Linux tests do not reproduce it completely | stage 16 (compatibility), self-tests with a failing `git` (US-023/AK-11), manual test by the PO at the first delivery from the Mac |
| (R2, ADR-0012) An expired sign-in at the access protection is shown as “Offline”, app and catalog versions stop being updated | US-020: detection of `auth` (redirect, 401/403, HTML), notice with “Anmelden”, navigation network first; manual test H8 |
| Demo data technically inaccurate or license situation unclear | only publicly accessible information, source per material, notice “Demodaten ohne Gewähr” (Demo data without guarantee) (US-003 AK-7), subject-matter spot check by the PO |
| French texts close to machine translation | status `beta` in the language registry, subject-matter check by a human pending |
| Guards are heuristic (grep) | exceptions only with a `guard-ignore` comment, the review checks them |
| No offline use without a service worker | deliberate in release 1; superseded by ADR-0009 from release 2. Remains valid for browsers without a service worker (private mode): there as in release 1 (US-005 AK-3) |

## 12. Glossary
| Term | Meaning |
|---|---|
| Material number (Werkstoffnummer) | standardized number, e.g. `1.4301`; for aluminum the EN AW number (`EN AW-6082`) |
| Short name (Kurzname) | standardized short designation, e.g. `X5CrNi18-10` |
| Equivalent designation (Vergleichsbezeichnung) | designation in another system, e.g. AISI 304 |
| Content (Gehalt) | mass fraction of an alloying element in %; range, maximum, minimum, fixed value or balance (base element) |
| Catalog contract (Katalogvertrag) | `schemas/catalog/v1/catalog.schema.json`, versioned via `schemaVersion` |
| Namespace (i18n) | one text catalog file per building block, e.g. `overview.json` |
| Lock (i18n) | generated file with a hash of the German source text per translated key; detects outdated translations |
| Design variable (token) | semantic CSS variable for color/font, e.g. `--color-label`; the only source for the design |
| Guard | cheap grep check in stage 15 that prevents known faulty patterns |
| App shell | all files the app needs to start without the catalog (`./`, `assets/*`, manifest, icons); kept available by the service worker |
| Catalog version (Katalogstand) | date of the data version (`catalogVersion`) of the displayed catalog; “new version” = different content, not just a different date |
| Equivalent (Entsprechung) | equivalent designation in another standards system (AISI, UNS, AA); approximation without guarantee, not a statement of equivalence |
| Integrity rule / delivery rule | data rule that the app and the check chain both check / rule for deliveries only (check chain) |
| Build ID (Build-Kennung) | `dist/build-id.json` with the commit, version and “changed” (`dirty`) of the build; `deploy.sh` compares it with the checked-out state before the upload (ADR-0013) |
