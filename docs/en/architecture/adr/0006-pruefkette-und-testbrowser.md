# ADR-0006: Check chain and test browsers – WebKit mandatory in CI, Chromium as the local way out

> English version of [`docs/architecture/adr/0006-pruefkette-und-testbrowser.md`](../../../architecture/adr/0006-pruefkette-und-testbrowser.md). The German file is the source.

- **Status:** accepted (Approval 1 by PO, 2026-12-09)
- **Date:** 2026-12-09
- **Reference:** NFR-02, NFR-03, NFR-05, NFR-06, NFR-07, NFR-08, NFR-09, quality goals 1–3

## Context
NFR-08 requires iOS Safari. Playwright tests Safari-like engines via its WebKit build. In the agent container, Playwright 1.63.0 is preinstalled with Chromium under `/opt/pw-browsers`; **WebKit is missing, and the download is blocked by the network proxy** (finding 2026-12-09). GitHub Actions (`ubuntu-latest`) can install WebKit. The check chain should already run green now, although no code exists yet, and stay under 10 minutes.

## Options
| Option | Advantages | Disadvantages |
|---|---|---|
| **A: Two Playwright projects `webkit-iphone` and `chromium-iphone`; locally without WebKit only Chromium with a warning, in CI WebKit mandatory** | agents can test locally; proof of NFR-08 in CI | Safari quirks only show up in CI, not locally |
| B: WebKit mandatory everywhere | stricter | never green locally in the container, agents blocked |
| C: Chromium only | simple | NFR-08 cannot be proven |

## Decision
Option A, supplemented by a short manual test on a real iPhone before the release (question to the PO).

**Stages** (`scripts/check.sh <nr>` runs individual stages):
| Stage | Content | Proof |
|---|---|---|
| `10-lint.sh` | ESLint (incl. jsx-a11y) without warnings, Prettier | quality goal 2 |
| `15-guards.sh` | grep guards G1–G10: platform APIs, network, formatting, framework-free domain logic, catalog access, unsafe HTML, navigation, texts in the JSX, colors/fonts only as design variables | ADR-0002…0005, 0007 |
| `20-typecheck.sh` | `tsc -b` strict | quality goal 2 |
| `25-i18n.sh` | self-test + completeness, placeholders, outdated translations, catalog texts | NFR-09, NFR-11, US-004 AK-6 |
| `26-catalog.sh` | ajv against schema v1 + data rules | ADR-0002, NFR-11 |
| `30-unit.sh` | Vitest with coverage ≥ 80% (lines, statements, functions, branches) incl. time measurement NFR-06 | quality goals 1, 2 |
| `40-build-size.sh` | `vite build`, sum of all files gzip -9 ≤ 500,000 bytes | NFR-05 |
| `50-e2e.sh` | Playwright against `vite preview`: E2E, axe (WCAG 2.2 AA) in light **and** dark mode, touch geometry ≥ 44 × 44 px / 8 px spacing, viewports 320/375/430 px, throttled loading (Chromium CDP: 1.6 Mbit/s, 150 ms) ≤ 3 s | NFR-03, -05, -07, -08, -10 |
| `60-audit.sh` | `npm audit --audit-level=high` over **all** dependencies (including build tools) | NFR-02, quality goal 3 |
| `70-trace.sh` | `scripts/trace.sh` | quality goal 1 |

- **Skipping:** As long as no `package.json` exists, Node stages skip with a notice (exit 0). As soon as it exists, skipping is ruled out; missing `node_modules` are an error. `25-i18n` and `26-catalog` skip only as long as their input files are missing.
- **Speed:** Vitest with limited workers (`maxWorkers: '50%'`) and a central `testTimeout` (10 s) in `vitest.config.ts`; Playwright with `workers: '50%'`, `fullyParallel: true`, central time limits in `playwright.config.ts`. Target for the full run < 5 minutes.
- **Versions:** `@playwright/test` exactly `1.63.0` (= preinstalled browsers `chromium-1243`); `PLAYWRIGHT_BROWSERS_PATH` stays unchanged. CI installs browsers with `npx playwright install --with-deps chromium webkit`.
- **Lighthouse** does not run in the check chain (too heavy); NFR-05 is proven by the size budget + throttled loading test.

## Consequences
- Green locally means: everything proven except WebKit. A PR is only ready for acceptance with a green CI run (incl. WebKit).
- An update of `@playwright/test` requires matching browsers in the container and in CI.
- **Catalog until the data delivery:** The demo catalog `public/data/catalog.json` is delivered by an external team (`docs/data/katalog-liefervertrag.md`). Until then, `26-catalog` skips only the catalog, with a notice, and continues to check the fixtures (`*.catalog.json` must pass, `invalid-*.json` must be rejected). With `REQUIRE_CATALOG=1`, a missing catalog is an error; the release and CI before a release set this variable. Once the catalog is there, it is always checked strictly.
- Guards are heuristic; a line can be exempted with `// guard-ignore: <Grund>` (reason), the reviewer checks every exception.

## Change in release 2 (accepted, Approval 1 PO, 2026-12-10)

### Finding: service worker in Playwright WebKit (checked 2026-12-09, Playwright 1.63.0, WebKit 26.6 in the container)
WebKit is now also present in the container (`/opt/pw-browsers/webkit-2359`); the assumption “WebKit is missing locally” no longer applies. A trial with a minimal service worker showed:

| Check | WebKit | Chromium |
|---|---|---|
| `navigator.serviceWorker`, registration, `ready`, page is controlled | yes | yes |
| Cache Storage and IndexedDB | yes | yes |
| `context.setOffline(true)`, then reload or new page | **fails** (“internal error”), also for precached files | service worker answers |
| `page.route('**/*', r => r.abort())` | **fails** (“Blocked by Web Inspector”) | service worker answers |
| Test server stopped or connection cut, then reload or deep link in a new page | service worker answers | service worker answers |
| `newContext({ serviceWorkers: 'block' })` | worker never controls | worker never controls |

### Decision
- **Offline E2E in both engines via a controllable test server** `e2e/support/app-server.ts` (Node, without a dependency): serves `dist/` with the headers from `dist/_headers`, its own port per test, switch `setNetwork('down')` (cut every connection immediately), catalog modes (replace content, HTTP status, hang, abort in the middle of the body) and a changed `sw.js` (new app version). `context.setOffline()` and `page.route()` are forbidden in offline tests (guard in stage 15, rule G15 for `e2e/offline-*.spec.ts`).
- **Default for all other E2E tests:** `serviceWorkers: 'block'` in `playwright.config.ts`, so that release 1 tests (among others `page.route` for loading errors) run unchanged and without a stored version. Offline tests switch over with `test.use({ serviceWorkers: 'allow' })` and their own server. Every test has a fresh browser context and thus empty storage (prerequisite for US-001 AK-5, US-003 AK-9 “no stored version”).
- **WebKit locally before every push** (workflow gate): `E2E_REQUIRE_WEBKIT=1 scripts/check.sh`. A WebKit browser missing locally remains a warning only outside this gate.
- **Limits of automation:** Playwright WebKit is not iOS Safari. The following cannot be proven automatically: home screen app start in airplane mode, the lifecycle “close the app in the app switcher” (US-008 AK-9), deletion of website data by iOS, VoiceOver. For US-005 to US-008, the **iPhone manual test is mandatory** and part of the Definition of Done (result in the plan or in `docs/plan/STATUS.md`).
- **Time measurement offline (NFR-12):** E2E measures “navigation until list visible” ≤ 3 s with the network cut and with a hanging catalog (US-006 AK-1, AK-6), in both engines.

### New and changed stages
| Stage | Change | Story |
|---|---|---|
| `15-guards.sh` | G11 service worker and cache APIs only in `src/platform/`, `src/sw/`; G12 `src/sw/` imports only from `src/sw/`; G13 no `navigator.onLine` (already active) · G14 catalog texts only via `catalogText` (US-016) · G15 no `setOffline`/`page.route` in offline E2E (US-005) | architect, US-016, US-005 |
| `25-i18n.sh` | all self-tests `scripts/check.d/lib/*.test.mjs`; approval check for status `released` | US-012, US-013 |
| `26-catalog.sh` | rule identifiers `DATA_RULES`, `invalid-rule-*`, `delivery-invalid-*`, standards systems | US-015, US-009 |
| `27-assets.sh` (new) | manifest icons `any`/`maskable` separate, maskable icon full-bleed with safe zone, `apple-touch-icon` square without transparency (PNG check with Node `zlib`, no dependency) | US-017 |
| `28-workflows.sh` (new) | every `uses:` in `.github/workflows/*.yml` with a 40-digit SHA (file and line in the error) | US-017 |
| `40-build-size.sh` | if `dist/sw.js` exists: `/sw.js` with `no-cache`, CSP with `worker-src 'self'`, no `import` in the worker (already active) | architect, US-005 |
| `50-e2e.sh` | unchanged; offline specs `e2e/offline-*.spec.ts` run in the same run | US-005 ff. |

**Pinning actions (US-017):** manually per release (`git ls-remote --tags https://github.com/<owner>/<action>` → SHA, version comment `# v4.2.2`). No additional tool; Dependabot for `github-actions` would be a later option (separate decision).
