# Material Compass (Werkstoffkompass)

> **Completed.** The Material Compass is a completed companion project to the book. It is not developed further; the repository is archived (read-only). Release 2 (use without a network, standards comparison) is finished and included here. Final state: [Release 0.3.1](docs/en/releases/0.3.1.md).

**Deutsch:** [README.md](README.md)

> **Reading this with the English book?** The app was built in German, so the German files are the originals. The English version of every document is in `docs/en/` with the same file name: where the book says `docs/vision.md`, open `docs/en/vision.md`. The templates from appendix A are in `docs/en/vorlagen/`, the house rules in `docs/en/house-rules.md`. What the book calls AC (acceptance criterion) is called `AK` here, because the tests refer to these IDs.

Mobile reference app for skilled workers in metalworking: standardized materials (steels, stainless steels, aluminum alloys) with standard, equivalent designations and alloying elements including content, searchable and filterable, in German, French and English, accessible. Release 1 is a static web app (PWA) for the iPhone with demo data. Vision: [docs/vision.md](docs/en/vision.md).

User manual: [docs/manual/bedienung.md](docs/en/manual/bedienung.md)

## About the book

This repository is the **companion repo** to the book _Your AI Software Factory_ (German original: „Deine KI Software Fabrik“). It contains the real Material Compass, which a team of AI agents built while the book was being written – with vision, stories, architecture decisions, plans, check chain and code. The empty factory from which you create your own project is the template `software-fabrik`.

> **Tip:** Don't read the Material Compass like code. Read it like a case file. The story files show every decision with its date, the build diary tells what happened on which day.

**Where to find what**

| You are looking for …                                  | Location in the companion repo                                                                                       | Chapter    |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ---------- |
| the team's house rules                                 | [`CLAUDE.md`](docs/en/house-rules.md)                                                                                | 7          |
| the playbook for the product owner                     | [`docs/playbook-product-owner.md`](docs/en/playbook-product-owner.md)                                                | 3, 16      |
| the vision                                             | [`docs/vision.md`](docs/en/vision.md)                                                                                | 8          |
| features and stories                                   | [`docs/features/`](docs/en/features/), [`docs/stories/`](docs/en/stories/)                                           | 9          |
| quality requirements                                   | [`docs/nfr.md`](docs/en/nfr.md), [`docs/quality-goals.md`](docs/en/quality-goals.md)                                 | 9, 10      |
| architecture and decisions                             | [`docs/architecture/arc42.md`](docs/en/architecture/arc42.md), [`docs/architecture/adr/`](docs/en/architecture/adr/) | 10         |
| the work plans per story                               | `docs/plan/US-*.md`                                                                                                  | 10, 11     |
| the status overview                                    | [`docs/plan/STATUS.md`](docs/en/plan/STATUS.md)                                                                      | 11         |
| the delivery contract and the sources of the demo data | [`docs/data/`](docs/en/data/)                                                                                        | 11, 12     |
| the check chain                                        | [`scripts/check.sh`](scripts/check.sh)                                                                               | 11         |
| the user manual                                        | [`docs/manual/`](docs/en/manual/)                                                                                    | 12, 13     |
| release notes and changes                              | [`CHANGELOG.md`](docs/en/CHANGELOG.md)                                                                               | 13         |
| build diary and raw texts of the briefings             | [`docs/briefings/`](docs/en/briefings/)                                                                              | 7–14       |
| the templates from appendix A                          | [`docs/vorlagen/`](docs/en/vorlagen/)                                                                                | Appendix A |

**Demo data:** The catalog contains demo data, not real standard data. The values are meant for trying things out and do not replace a standard; they are licensed under CC0 1.0 (sources and conditions: [docs/data/katalog-quellen.md](docs/en/data/katalog-quellen.md)).

**Addresses:** The documentation contains placeholders such as `<projekt>.pages.dev` instead of real addresses. The author's installations are protected and not publicly accessible.

**License:** MIT, see [LICENSE](LICENSE). You may copy the repository, change it and use it for your own purposes.

**Notes for readers of the book**

- **Chapter 13:** The app at `werkstoffkompass.pages.dev` is behind a sign-in and not public. To try it, start it locally (Node.js 22): `npm ci`, then `npm run build && npm run preview`, then open the address shown in the browser.
- **Chapter 17:** Release 2 is finished and included here: use without a network, equivalents and standards comparison, reviewed catalog texts. The state after that: English as a third language (0.3.0) and the closure release 0.3.1.
- **Chapter 11 and appendix A16:** The original commits (e.g. T1 to T7) are not included here. The process is shown by the construction diary, the work plans in `docs/plan/` and the story files in `docs/stories/`.

## Stack

React 19, TypeScript, Vite, Tailwind CSS 4. Runtime dependencies are only `react` and `react-dom`; router, i18n and service worker are our own code (development dependency `fake-indexeddb` only for tests). Tests: Vitest (unit/components), Playwright with axe (E2E, accessibility). Reasons: [ADR-0001](docs/en/architecture/adr/0001-plattform-und-stack.md).

## Prerequisites

- Node.js 22 (the version is in `.nvmrc`, e.g. `nvm use`)
- npm
- For the E2E tests: Playwright browsers (`npx playwright install --with-deps chromium webkit`). Without WebKit, only Chromium runs locally; WebKit is mandatory in CI ([ADR-0006](docs/en/architecture/adr/0006-pruefkette-und-testbrowser.md)).

## Commands

| Purpose                                      | Command                                              |
| -------------------------------------------- | ---------------------------------------------------- |
| Install dependencies                         | `npm ci`                                             |
| Development server                           | `npm run dev`                                        |
| Production build to `dist/`                  | `npm run build`                                      |
| View the build locally                       | `npm run preview`                                    |
| Unit tests                                   | `npm test`                                           |
| Lint                                         | `npm run lint`                                       |
| E2E tests                                    | `npx playwright test`                                |
| Entire check chain (gate)                    | `scripts/check.sh`                                   |
| Individual stages / list                     | `scripts/check.sh 10 25` / `scripts/check.sh --list` |
| Traceability story/acceptance criterion/test | `scripts/trace.sh`                                   |

The check chain (`scripts/check.d/`) covers lint, guards, type checking, translations, catalog, unit tests, build size, E2E, audit and traceability. CI (`.github/workflows/ci.yml`) runs it on every pull request.

New stages and rules since release 2:

| Stage / rule         | Purpose                                                                                                                                                                                                                                                                            |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 27 `27-assets.sh`    | Checks the manifest and icons (ADR-0007): separate `maskable` icons in 192 and 512 px (no “any maskable”), background without a transparent edge, logo mark inside the safe zone (central circle, 80% of the edge length), `apple-touch-icon-180.png` square without transparency. |
| 28 `28-workflows.sh` | Checks that every `uses:` entry under `.github/workflows/` points to a full commit SHA (40 hex characters, optionally with a version comment); local references `./…` are exempt. A tag or branch makes the stage fail with file and line and thus blocks the merge (ADR-0008).    |
| Guard G14 (stage 15) | Catalog texts (group and element names) only via `catalogText`/`useCatalogText`; no literal `catalog:…` outside `src/i18n/` (ADR-0003).                                                                                                                                            |

Usage: `scripts/check.sh 15 27 28`.

### Check chain locally on macOS (US-019)

**Prerequisites:** The preinstalled bash 3.2 of macOS is enough; a newer bash (e.g. via Homebrew) is not needed. The scripts under `scripts/` use only tools compatible with bash 3.2 and BSD. Required are:

- Node.js in the project version (22, see `.nvmrc`) and npm; then run `npm ci` once (and `npm ci --prefix scripts/deploy` for stage 29 if there is no `node_modules` there yet).
- The Playwright browsers: `npx playwright install --with-deps chromium webkit`. Without WebKit, stage 50 runs only with Chromium and points this out; with `E2E_REQUIRE_WEBKIT=1`, a missing WebKit becomes an error.
- A network connection for stage 60 (`npm audit`).
- The check chain does not need any further tools such as `jq`, GNU `sed` or GNU `coreutils`.

**What applies since US-019:**

- **Stage 16 (`16-compat.sh`)** checks the scripts under `scripts/` (without `node_modules`) and fails as soon as a script contains a Bash 4 or GNU-only construct, e.g. `mapfile`, `declare -A`, `${var,,}`, `xargs -r`, `sed -i` without an attached suffix (also `sed -i ''` and `--in-place`), `grep -P`, `readlink -f`, `date -d`, `stat -c`, `sha256sum`, `timeout`. The message names file, line and construct. Permitted forms are e.g. a `while read` loop, `sed -i.bak` (the only form that runs on both systems), `shasum -a 256`. An exception is possible only in the same line with `# compat-ignore: <Grund>` (reason); an empty reason fails. The check works line by line with patterns; matches inside strings are therefore possible (false alarm), in which case set `# compat-ignore: <Grund>`. The same stage runs the self-tests of the check chain (guards with a positive control, empty file list, aborting stages).
- **Stage 15 (guards)** reports red if the file list of a rule stays empty although source files exist, instead of counting the rule as passed.
- **Every stage reports red on an abort** (`set -e` and error notice in `scripts/check.d/lib/common.sh`): A command that fails unexpectedly aborts the stage with “Abbruch” (abort), `scripts/check.sh` ends with status ≠ 0, and no stage that did not run completely reports ✅. Only deliberate skipping (`skip`, “übersprungen” (skipped), ADR-0006) remains permitted.
- **`scripts/trace.sh`** aborts (red) if there is no Git working copy, a tool fails or a story has no `status:`; this is intended (“never falsely green”). Tracked but deleted test files are skipped.
- **`CHECK_DIR`** points `scripts/check.sh` to a different stage directory. The variable is meant only for the self-tests; do not set it in everyday work.

**Authoritative run (PO decision, 2026-12-12):** What counts for push and delivery is the complete green run under Linux (container or CI) on exactly the commit that is delivered. This commit hash is named with every delivery so that it can be compared with the Mac build. The run on the Mac is an additional view: it must complete without a false green, and only the known exceptions listed below may be red. Everything else that is red is a real error.

**Known exceptions on macOS (WebKit, project `webkit-iphone`):** WebKit on macOS draws a `<select>` natively at a height of 25 px, even if the app sets `min-h-tap` (44 px). That is why touch target tests that check the overview with the filter selection fields (material group, element, standards system) fail there. Under Linux (container, CI), this does not occur; the project `chromium-iphone` is not affected. Affected are tests that call `expectTouchTargets` (`e2e/support/touch-targets.ts`, checks all `select` elements of the page for ≥ 44 px) on a page with filter selection fields or that measure a `select`; the list below shows the confirmed status. The language switcher consists of buttons, not of a `<select>`; detail pages have no `<select>`.

Status: confirmed in the Mac run of 2026-12-12 on 4ed5bcb. Exactly 22 tests were red there, all in the project `webkit-iphone`. Everything else was green; new red tests outside this list are real errors.

| Spec file                            | Test name (pattern)                                                                           | Number | Reason (from the code)                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------ | --------------------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `e2e/us-001-overview.spec.ts`        | `US-001/AK-10: touch targets and no horizontal scroll at <320\|375\|430> px`                  | 3      | `expectTouchTargets` on the overview, filter `select` 25 px                                                                                                                                                                                                                                                                                                                                                            |
| `e2e/us-001-catalog.spec.ts`         | `US-001/AK-10: real catalog at <320\|375\|430> px: no horizontal scroll, targets >= 44 px`    | 3      | as above                                                                                                                                                                                                                                                                                                                                                                                                               |
| `e2e/us-002-search-filter.spec.ts`   | `US-002/AK-10: touch targets at <320\|375\|430> px (<de\|fr>)`                                | 6      | as above                                                                                                                                                                                                                                                                                                                                                                                                               |
| `e2e/us-004-header-overflow.spec.ts` | `US-004/AK-10: no horizontal page overflow at 320 px, <120\|200> % text, overview (<de\|fr>)` | 2      | The test first checks the horizontal overflow (`horizontalOverflow`) and at the end `expectTouchTargets` on the overview, so also the filter `select` elements. Which of the two checks triggers in the Mac run cannot be seen from the code; the view `detail` (no `select`) is green. The error message of the Mac run clarifies this. Fluctuates on the Mac: in the second Mac run (3225a8e) only fr red, de green. |
| `e2e/us-010-system-filter.spec.ts`   | `US-010/AK-9: system filter is at least 44 px at <320\|375\|430> px (<de\|fr>)`               | 6      | measures the standards system `select` directly (height ≥ 43.5 px)                                                                                                                                                                                                                                                                                                                                                     |
| `e2e/offline-us-008.spec.ts`         | `US-008/AK-10: touch targets >= 44 px, nothing covered, notices in the page flow (<de\|fr>)`  | 2      | `expectTouchTargets` on the page with all notices and the filter `select` elements                                                                                                                                                                                                                                                                                                                                     |

Not red in the Mac run, although they also check touch targets: `US-004/AK-10: switcher touch geometry`, `US-007/AK-8` (status line, also offline) and the remaining `US-008/AK-10` tests (widths with text at 200%).

Touch target tests on detail pages (`US-003/AK-10`, `US-009/AK-4`) are not affected because there is no `<select>` there.

The earlier language-dependent unit test that was red on the Mac was fixed with US-004 and is not on the list.

### Updating actions (pinned by commit SHA)

Pinned actions do not receive security updates automatically. Therefore, for each release (check item in the release checklist, [playbook](docs/en/playbook-product-owner.md)):

1. Determine the latest version, e.g. `git ls-remote https://github.com/actions/checkout 'refs/tags/v4*'`. For annotated tags, use the line with `^{}`; it names the commit.
2. Replace the SHA in `.github/workflows/*.yml` and adapt the version comment: `uses: actions/checkout@<40-stellige-SHA> # v4.x.y`.
3. Run `scripts/check.sh 28` and have the pull request checked by CI.
   New workflow files may contain only pinned references.

## Offline and updating (service worker)

Decision and details: [ADR-0009](docs/en/architecture/adr/0009-offline-und-aktualisierung.md). In short:

- **Two separate versions:** The service worker holds only the app interface (cache `wk-app-<version>`). The app itself loads, checks and saves the catalog in IndexedDB (`src/platform/catalogStore.ts`, `src/catalog/offlineCatalogRepository.ts`); a catalog change never reloads the app, an app update never deletes the catalog.
- **Source** `src/sw/` (`sw.ts` wiring, `strategy.ts` and `precache.ts` pure, tested functions). Only imports from `src/sw/` (guard G12), so that `dist/sw.js` remains a standalone file.
- **Build:** The plugin `werkstoffkompass-sw` in `vite.config.ts` bundles `src/sw/sw.ts` after the main build as `dist/sw.js` (unhashed, root) and inserts the list of files to be kept available, including the version identifier (all files in `dist/` except `_headers`, `sw.js`, `data/**`). Registration exists only in the production build; `npm run dev` runs without a service worker. To try it out: `npm run build && npm run preview`.
- **`public/_headers`:** `/sw.js` with `Cache-Control: no-cache` so that new versions are found; the CSP contains `worker-src 'self'`. Stage 40 checks both.
- **Update flow:** The browser checks `sw.js` on every navigation, and additionally when the user returns to the app (at most once every 60 s). A waiting new worker creates the notice “Neue Version verfügbar” (New version available); “Jetzt neu laden” (Reload now) sends `SKIP_WAITING`. Without any action, it becomes active as soon as the app has been closed completely. New catalog version: check at the start, on returning, on `online` and by hand; display via “Jetzt anzeigen” (Show now).

### Tests for offline

- **Test server** `e2e/support/app-server.ts`: delivers `dist/` with the headers from `_headers` and can “switch off” the network, replace the catalog response (different content, error status, hanging, abort in the middle of the content), deliver a different `sw.js` version and count requests.
- **Offline specs** `e2e/offline-us-00*.spec.ts` set `test.use({ serviceWorkers: 'allow' })`; all other specs run with `serviceWorkers: 'block'` (`playwright.config.ts`). They need a build (`npm run build`).
- **Guard G15** (stage 15): In `e2e/offline-*.spec.ts`, `setOffline(`, `.route(` and `routeFromHAR(` are forbidden because Playwright WebKit would thereby also block requests that the service worker would answer; the network is controlled only via the test server.
- On the iPhone, automation cannot replace checking offline use and updating: mandatory manual test [sections 9 to 17](docs/en/manual/handtest-iphone.md).
- **`fake-indexeddb`:** development dependency, only for unit tests of the storage port; it is not delivered.

## Review list for French texts

`node scripts/i18n-review.mjs list` creates the file `fr-pruefliste-<stand>.md` under `docs/review/` with all French texts and their German source text (a human fills in “Ergebnis” (result) and “Anmerkung” (comment)); `list --since-approval` delivers only what is new since the last approval, `stand` outputs the current version. The file is generated and is never changed by hand; existing lists are not overwritten. Procedure and approval note: [docs/review/README.md](docs/en/review/README.md).

## Configuration

One optional environment variable (example: `.env.example`):

| Variable           | Meaning                                                                                                                                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `VITE_CATALOG_URL` | Address of the catalog file. Empty (default) = `./data/catalog.json`. A catalog on a different origin is blocked by the CSP; in that case, adapt `connect-src` in `vite.config.ts` and `public/_headers` (ADR-0002, ADR-0008). |

There are no secrets. On Cloudflare Pages, `NODE_VERSION=22` is also set (see Hosting).

## Project structure

```text
src/app/         shell, router (hash routing), catalog state
src/features/    views: overview, search, detail, language, status
src/domain/      business logic without a framework: sorting, search, filters, display of content
src/catalog/     load the catalog and check it at runtime (CatalogRepository)
src/i18n/        translation module, text catalogs in locales/<sprache>/
src/platform/    ports for device functions (catalog storage, service worker registration)
src/sw/          service worker (bundled into dist/sw.js)
src/styles/      design variables, dark mode
public/          static files: data/catalog.json, icons, manifest, _headers
schemas/         JSON schema of the catalog (v1)
e2e/             Playwright tests
scripts/         check chain (check.d/), trace.sh, worktree-setup.sh
docs/            stories, architecture, plans, data, user manual
```

## Catalog and delivery contract

The demo catalog (41 materials) is in `public/data/catalog.json` and follows the schema `schemas/catalog/v1/catalog.schema.json`. It is language-neutral; group and element names are in `src/i18n/locales/<sprache>/catalog.json`.

- Delivery contract for data suppliers: [docs/data/katalog-liefervertrag.md](docs/en/data/katalog-liefervertrag.md)
- Sources and limits (demo data without guarantee): [docs/data/katalog-quellen.md](docs/en/data/katalog-quellen.md)
- Rules: The delivery contract distinguishes between **integrity rules** (references, uniqueness; checked by stage 26 and, at runtime, by the app when loading; a violation prevents the display) and **delivery rules** (only stage 26, the app accepts such catalogs). Every rule has an identifier in the error message. Details and list: [docs/data/katalog-liefervertrag.md](docs/en/data/katalog-liefervertrag.md).
- Checking: `scripts/check.sh 26` (schema and data rules), `scripts/check.sh 25` (translations of the elements).

## Multiple languages

German is the source, French and English are beta. A new language without a code change (ADR-0003):

1. Create the folder `src/i18n/locales/<code>/` and translate the files from `de/` (`common`, `overview`, `search`, `detail`, `status`, `language`, `catalog`).
2. Add `meta.json`: `{ "code": "<code>", "nativeName": "...", "status": "beta", "source": false }`.
3. Generate lock files: `node scripts/check.d/lib/i18n-check.mjs --update-lock <code>`.
4. `scripts/check.sh 25` must be green. It also checks that the runtime knows the number and date formats of the language (US-004/AK-11). Limit: the check uses Node's ICU data; whether Safari on iOS knows the language must additionally be checked on the device when adding it.
   Changes to texts are made in German first.

## Hosting

Cloudflare Pages, public under `*.pages.dev` ([ADR-0008](docs/en/architecture/adr/0008-hosting-cloudflare-pages.md)). Setup: [docs/manual/hosting-cloudflare.md](docs/en/manual/hosting-cloudflare.md). Security headers are in `public/_headers`.

## Architecture and requirements

- [Architecture (arc42)](docs/en/architecture/arc42.md), [ADRs](docs/en/architecture/adr/)
- Stories `docs/stories/`, features `docs/features/`, [NFRs](docs/en/nfr.md), [quality goals](docs/en/quality-goals.md)
- Status overview: [docs/plan/STATUS.md](docs/en/plan/STATUS.md)
- Manual test on the iPhone: [docs/manual/handtest-iphone.md](docs/en/manual/handtest-iphone.md)

## How we work

The project is implemented by a team of agents; rules in [CLAUDE.md](docs/en/house-rules.md), role of the product owner in the [playbook](docs/en/playbook-product-owner.md). Agents and skills are in `.claude/`. `scripts/worktree-setup.sh` sets up agent worktrees.
