# Release 2 – Overview of the work plans

> English version of [`docs/plan/release-2.md`](../../plan/release-2.md). The German file is the source.

- **Scope:** F-05 (US-014, US-015, US-016, US-017), F-03 (US-005, US-006, US-007, US-008), F-04 (US-009, US-010; US-011 deferred), F-02 check of the French (US-012; US-013 as mechanics, completion after the human review). Order according to the PO decision: F-05, F-03, F-04, French check; technically mandatory are only US-015 before US-006 and US-005 before US-006.
- **Architecture:** ADR-0009 (new) and “Release 2” changes in ADRs 0001–0006, 0008, all **accepted** (Approval 1 PO, 2026-12-10); arc42 sections 2–12 updated. Already implemented (architect): guards G11–G13 in stage 15 and the service worker check in stage 40 (takes effect as soon as `dist/sw.js` exists).
- **New dependencies:** no runtime dependency. One optional development dependency `fake-indexeddb` for unit tests of the storage port (US-006), see item 4 under “Approval 1”.

## Order and parallelism

```mermaid
flowchart LR
  S1["Step 1 (F-05)<br/>US-015 ∥ US-016 ∥ US-014 ∥ US-017"] --> S2["Step 2<br/>US-005 ∥ US-010 ∥ US-012"]
  S2 --> S3["Step 3<br/>US-006 ∥ US-009 ∥ US-013 (mechanics)"]
  S3 --> S4["Step 4<br/>US-007 ∥ US-008/T1 (app version)"]
  S4 --> S5["Step 5<br/>US-008/T2 (catalog notice, manual check)"]
  S5 --> S6["Step 6<br/>Freeze texts, generate review list (US-012/T3), Release 0.2.0"]
  S6 -. after the human review .-> S7["Follow-up delivery<br/>US-013/T2: status released"]
```

| Step | Tasks (parallel, no overlapping files) | Prerequisite | Effort (agent days) |
|---|---|---|---|
| 1 | US-015/T1 (`fullstack-dev`), US-015/T2 (`data-analyst`), US-016/T1 (`frontend-dev`), US-014/T1 (`frontend-dev`), US-017/T1 (`fullstack-dev`) | Approval 1 | 0.5 + 0.5 + 0.5 + 0.5 |
| 1b | Acceptance tests US-014, US-015, US-016 (`tester`, one spec file each, parallel) | Integration of step 1 | 0.5 |
| 2 | US-005/T1 (`fullstack-dev`), US-010/T1 (`frontend-dev`), US-012/T1 (`fullstack-dev`) | Step 1 integrated | 1.5 + 0.5 + 0.5 |
| 2b | US-005/T2 (`tester`: test server + offline E2E), US-010/T2 (`tester`) | T1 in each case | 0.5 + 0.25 |
| 3 | US-006/T1 (`fullstack-dev`), US-009/T1 (`frontend-dev`), US-009/T2 (`data-analyst`), US-013/T1 (`fullstack-dev`) | US-005, US-015 integrated | 1.5 + 1 + 0.25 + 0.5 |
| 3b | US-006/T2 (`tester`), US-009/T3 (`tester`) | T1 in each case | 0.5 + 0.25 |
| 4 | US-007/T1 (`frontend-dev`), US-008/T1 (`fullstack-dev`) | US-006 integrated | 0.5 + 0.5 |
| 5 | US-008/T2 (`frontend-dev`), then US-007/T2 and US-008/T3 (`tester`) | US-007/T1, US-008/T1 | 0.5 + 0.5 |
| 6 | US-012/T3 generate the review list (supervisor runs the script), release preparation (`release-manager`) | all texts frozen | 0.25 |
| per PR | Docs (`tech-writer`): changelog, manual, manual test list – **one after another**, never two docs tasks at the same time | Integration of the PR | 0.25 per PR |

**Total:** about 11–12 agent days of work; with parallelism about **5–6 working days** of lead time, plus waiting time for iPhone manual tests and approvals by the PO (one manual test per offline story, gate “iPhone manual test early”). No story is larger than M; US-006 is at the upper limit (split prepared, see plan US-006).

## Shared files – exactly one writer per step

| File / area | Step 1 | Step 2 | Step 3 | Step 4 | Step 5 |
|---|---|---|---|---|---|
| `src/test/fixtures/**` (incl. README) | US-015/T2 | – | US-009/T2 | – | – |
| `scripts/check.d/lib/catalog-check.mjs`, `26-catalog.sh` | US-015/T2 | – | US-009/T2 | – | – |
| `src/catalog/parseCatalog.ts`, `src/catalog/catalog.test.ts` | US-015/T1 | – | US-009/T1 | – | – |
| `src/catalog/*` except `parseCatalog.ts` | – | – | US-006/T1 | – | – |
| `scripts/check.d/15-guards.sh` | US-016/T1 (G14) | US-005/T1 (G15) | – | – | – |
| `scripts/check.d/lib/i18n-check.mjs`, `i18n-check.test.mjs`, `25-i18n.sh` | US-016/T1 (only the test name in `i18n-check.test.mjs`) | US-012/T1 | US-013/T1 | – | – |
| `src/platform/index.ts` | US-014/T1 | US-005/T1 | US-006/T1 | – | – |
| `src/app/App.tsx` | US-014/T1 | – | – | US-008/T1 | – |
| `src/app/App.test.tsx` | US-014/T1 | – | – | US-008/T1 | – |
| `src/app/router/route.ts` (+test) | US-014/T1 (only the export `ROUTE_NAMES`) | US-010/T1 | – | – | – |
| `src/features/search/useOverviewQuery.ts` | – | US-010/T1 | – | – | US-008/T2 |
| `src/features/updates/UpdateNotices.tsx`, `updates.json` | – | – | – | US-008/T1 (new) | US-008/T2 |
| `e2e/us-003-detail.spec.ts`, `e2e/us-001-catalog.spec.ts` | – | – | US-009/T3 and US-006/T2 respectively | – | – |
| `docs/review/README.md` | – | US-012/T1 | US-013/T1 | – | – |
| `src/app/AppShell.tsx` | US-017/T1 (only the comment) | – | – | – | – |
| `src/app/catalog/*` | – | – | US-006/T1 | – | – |
| `src/features/overview/OverviewPage.tsx` | – | US-010/T1 | – | US-007/T1 | – |
| `src/features/status/OverviewStatus.tsx` | – | – | – | US-007/T1 (new) | US-008/T2 |
| `src/features/detail/*` | US-016/T1 | – | US-009/T1 | – | – |
| `src/features/search/*` | US-016/T1 | US-010/T1 | – | – | – |
| `src/i18n/format.ts` | – | – | – | US-007/T1 | – |
| `src/i18n/index.ts` | US-016/T1 | – | – | US-007/T1 | – |
| Text catalogs `src/i18n/locales/{de,fr}/<ns>.json` | each task only its own namespace: `title` (US-014) | `search` (US-010) | `detail`, `equivalents` (US-009) | `offline` (US-007), `updates` (US-008/T1) | `updates` (US-008/T2) |
| `src/i18n/locks/fr/*.lock.json` | **generated** – regenerate after every integration (supervisor) | ← | ← | ← | ← |
| `vite.config.ts`, `public/_headers`, `playwright.config.ts`, `tsconfig*.json`, `vitest.config.ts`, `eslint.config.js` | – | US-005/T1 | – | – | – |
| `package.json`, `package-lock.json` | – | – | US-006/T1 (only if `fake-indexeddb` is approved) | – | – |
| `e2e/support/app-server.ts` | – | US-005/T2 | – (read only) | – | – |
| `.github/workflows/*`, `public/manifest.webmanifest`, `public/icons/*` | US-017/T1 | – | – | – | – |
| `CHANGELOG.md`, `docs/manual/*`, `README.md` | Docs task of the PR being integrated (`tech-writer`), one after another | ← | ← | ← | ← |
| `docs/data/katalog-liefervertrag.md` | US-015/T2 | – | US-009/T2 | – | – |
| `docs/plan/STATUS.md` | only the supervisor | ← | ← | ← | ← |

Generated files (FR locks, later the review list) are **regenerated** after every cherry-pick, never merged by hand.

## Branches and pull requests

**PO decision (2026-12-10, Approval 1 item 5):** Implementation story by story on the session's working branch, one preview and one iPhone manual test per story, at the end one release PR to `main` (Approval 2). The following proposal with `release/0.2.0` and story PRs therefore does not apply; the PR bundling below remains as the structure for the manual tests.


Recommendation: one integration branch `release/0.2.0` (from `main`), story branches `story/US-0xx-kurzname` from it. Every story branch gets a Cloudflare preview (gate “Preview early”), the PR targets `release/0.2.0`. Approval 2 remains the merge of the release PR `release/0.2.0` → `main`. This way `main` = production, and the offline functions go live only together.

| PR | Content | Reason |
|---|---|---|
| PR-1 | US-015 + US-016 + US-014 + US-017 (F-05) | four small, independent stories; one shared manual test |
| PR-2 | US-005 | check the service worker on its own (preview + iPhone) before data is stored offline |
| PR-3 | US-010 | small, independent |
| PR-4 | US-006 | core of F-03, its own manual test |
| PR-5 | US-009 | detail view, delivery contract |
| PR-6 | US-007 + US-008 | same interface (status line, notices), shared manual test |
| PR-7 | US-012 + US-013 (mechanics) | only scripts and check chain, no interface |
| Release PR | `release/0.2.0` → `main`, version 0.2.0, release notes | Approval 2 |

If more individual PRs are wanted, PR-1 can be split by story; the files do not overlap.

## Working-method gates per story (from `docs/quality-goals.md`)
- **Preview early:** preview address per story branch in `docs/plan/STATUS.md`; smoke test there before the review.
- **iPhone manual test early:** items per story in the respective plan (section “Manual test”) and in `docs/manual/handtest-iphone.md`; mandatory for US-005 to US-008.
- **WebKit before every push:** `E2E_REQUIRE_WEBKIT=1 scripts/check.sh` locally; the report of every task names the run.
- **Release notes before the merge:** comparison with the stories, status of French (beta), catalog version, known limitations (iOS can delete stored data).

## Plans
`docs/plan/US-005.md` … `US-010.md`, `US-012.md` … `US-017.md`. US-011 is deferred and not planned.

## Items for Approval 1 (Release 2)

All items 1–7 approved as recommended by the PO on 2026-12-10.

1. **ADR-0009 Offline:** own service worker without Workbox; app shell “cache first”; catalog stored by the app in IndexedDB, content comparison, all or nothing; notices instead of a forced reload. Recommendation: accept.
2. **Test path for offline (ADR-0006, change):** offline E2E via a controllable test server in Chromium and WebKit; iPhone manual test mandatory for US-005–US-008. Recommendation: accept.
3. **Integrity rules vs. delivery rules (ADR-0002, change):** The app rejects contradictory catalogs, but **not** an unknown standards system (only the check chain checks that), so that new systems can arrive without an app change. Recommendation: accept.
4. **`fake-indexeddb` (development dependency, tests only, without dependencies of its own):** enables unit tests of the storage port (coverage ≥ 80%). Alternative without a dependency: check the port only via E2E and exclude it from coverage. Recommendation: allow.
5. **Branch/PR layout:** integration branch `release/0.2.0`, seven PRs as above; the PO merges the story PRs (or he explicitly allows the supervisor to merge into the integration branch). Recommendation: accept the layout, define the merge rule.
6. **US-013:** deliver the mechanics (approval check) in Release 2, status `released` only in a follow-up delivery after the human review. Recommendation: accept.
7. **Technical definitions without any effect on the subject matter, for information:** date format “9. Dezember 2026” (December 9, 2026) (`dateStyle: 'long'`), automatic catalog check at the start, when returning to the app (at most once per minute) and when the connection comes back.
