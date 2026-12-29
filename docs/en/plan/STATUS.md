# Project status Material Compass

> English version of [`docs/plan/STATUS.md`](../../plan/STATUS.md). The German file is the source.

As of: 2026-12-29 · **Project completed** (PO decision: only a companion repo to the book, no further development) · **Release 0.3.1** (closure, not delivered) · Release 0.3.0 (tag `v0.3.0`, English as third language) · **Production: 0.3.0, frozen**, delivered from the PO's Mac on 2026-12-28, behind Cloudflare Access (permanently, PO decision); PO manual test of English on the iPhone passed (`docs/releases/handtest-0.3.0.md`) · GitHub Actions stays off, delivery from the PO's Mac via `scripts/deploy/deploy.sh` (`DEPLOY_BRANCH=main`)

This file is the view for the PO. The source of truth remains the story files in `docs/stories/`, the plans in `docs/plan/` and the check chain (`scripts/check.sh`, `scripts/trace.sh`).

## F-01 Material search

| Story | Title | Status | AKs total | AKs with test | Next step |
|---|---|---|---|---|---|
| US-001 | Material overview | released (0.1.0) | 10 | 10 | – |
| US-002 | Search and filter | released (0.2.0) | 15 | 15 | – |
| US-003 | Material details | released (0.1.0); line break correction (manual test 6.7) | 11 | 11 | – (retest 6.7 passed 2026-12-12) |

## F-02 Multiple languages

| Story | Title | Status | AKs total | AKs with test | Next step |
|---|---|---|---|---|---|
| US-004 | Language German and French | released (0.2.0) | 11 | 11 | – |
| US-022 | English as a third language | released (0.3.0) | 6 | 6 | – |

## Data

- Demo catalog (41 materials) delivered by the data team (PR #1), new delivery with the base element first (PR #2, PO decision 2026-12-09) integrated, valid against the schema.
- Subject-matter spot check confirmed by the PO (2026-12-09).
- Equivalent designations checked and catalog approved for Release 1 by the PO (2026-12-09).
- Manual test on the iPhone passed by the PO (2026-12-09, preview version 65c29fe); retest after the review corrections passed (2026-12-09, version ee7d999).

## Project closure (2026-12-29)

PO decision: The Material Compass is not developed further and remains only the companion repo to the book. The repository is archived after release 0.3.1 (read-only).

1. Open stories deferred: US-011, US-018, US-019, US-021. US-023 `fertig` (done; manual test AK-7 dropped because nothing is delivered any more).
2. Closure release 0.3.1: US-023 and the closure note, with English versions; not delivered.
3. Production stays frozen on 0.3.0 behind the access protection for the time being.

No longer pursued: NFR-04 checks, VoiceOver manual test, human review of French and English.

## Open decisions and tasks of the PO

- **PO decision on 0.2.0 (2026-12-21):** US-018 (first Actions run AK-9, AK-15 to AK-17) and US-019 (AK-6/AK-7 in `trace.sh`) do not block the release; they concern only delivery and the check chain and count as a known limitation (in the release notes). Open: How do docs and manual test AKs count as completed in `trace.sh`? US-012 and US-013 count as done; French stays beta until the human review (US-013).
- Observation from manual test 18.6: The redirect back after the sign-in happens without `?login`; not an error, noted by the PO as an observation.
- **Push trigger in the CI workflow (US-018/AK-1):** temporarily only `workflow_dispatch`; GitHub Actions stays off (PO decision). Reset only when Actions are used again: restore the push trigger in `.github/workflows/ci.yml` and the expectation in `scripts/deploy/deploy-lib.test.mjs`.

- **PO decision 2026-12-16 (exception to the freeze):** Icons and the app description are exempted from the access protection (Access “Public path overrides”: `/icons/*`, `/manifest.webmanifest`, for production and previews). Occasion: When adding the app to the Home Screen, iOS showed a substitute icon “W” instead of the compass icon, because the icon request was redirected to the sign-in page (ADR-0012, risk H7). Carried out by the PO in the dashboard.

- **PO decision 2026-12-16 (plan for Monday, December 21):** Production stays 0.1.0; the preview shows the functionally complete release candidate `0.2.0-rc.1` (no merge to `main`, no tag before the presentation). Both reachable via Cloudflare and protected. A separate computer runs along as an up-to-date mirror and delivers the preview. GitHub Actions is paused until after the presentation so that nothing is delivered automatically. After 13:00: manual test section 18, US-021, release PR, merge by the PO, Actions on again. Release note: `docs/releases/0.2.0-rc.1.md`; French review list generated (`docs/review/fr-pruefliste-3c65e40c06be.md`).

- The freeze (until 2026-12-21, 13:00) has expired.
- **PO decisions 2026-12-15 on US-020:** Release 0.2.0 goes to production only after US-020; smoke test behind the access protection as a separate story US-021; “Anmelden” (Sign in) without a network shows “Offline”; adaptation of the vision/F-03 (sign-in, data protection) after the presentation.

- **Access protection (as of 2026-12-15):** ADR-0012 “Zugangsschutz per Cloudflare Access” (access protection via Cloudflare Access) accepted (Approval 1 PO, 2026-12-15, variant Z1). Link for the presentation on Monday: production (0.1.0). Set up on 2026-12-15: production, previews and hash addresses are protected (H2). The emergency shutdown takes effect in seconds (H9). The sign-in on the iPhone works (H1 partially, H3). Open: cross-check with an address that has not been invited, send the invitation. Open: confirm the session duration (proposal 1 month), vision/GDPR wording (after the presentation), service token for the smoke test (US-021, after the freeze), team name.

- **Delivery (as of 2026-12-12):** The Git connection of Cloudflare Pages had failed; GitHub Actions did not start (0 runs), clarification with GitHub was in progress. The Pages project was created anew (Direct Upload, same address). Until further notice, delivery takes place **from the PO's Mac** (PO decision 2026-12-11: no delivery from the cloud environment, no allowed address for it). Rule (PO decision 2026-12-12): what counts is the green Linux run on exactly the delivered commit; the supervisor names the commit hash with every delivery.
- Network secret for `api.cloudflare.com` in the cloud environment: currently not used (upload from the environment fails at the proxy, ADR-0011). Recommendation: remove the secret and revoke the key “Cloud-Umgebung Auslieferung” (cloud environment delivery) at Cloudflare if path B is no longer pursued – PO decision.
- GitHub secret `CLOUDFLARE_API_TOKEN`: replaced with a new key on 2026-12-12 (the old one had a start date in June 2027). Proof only with the first Actions run (US-018/AK-9).
- PO decision (2026-12-10): edge cases of the search with a period confirmed (US-002 AK-12 to AK-15); ADR-0010 accepted, US-018 with Release 2. ADR-0011 (bridging from the cloud environment) accepted on 2026-12-10, currently not used (see above).

- PO decision (2026-12-10): VoiceOver manual test (sections 3 and 15) only after the release with the finished version; findings go into a follow-up release. Log: `docs/releases/handtest-0.2.0.md`

- Remove the old worker link “werkstoffkompass” at Cloudflare/GitHub if the red check “Workers Builds” appears again
- Release 2: continue the iPhone manual test on the preview (retests 6.7 and “1.4” passed 2026-12-12): sections 13, 14, 16 and 12.1/12.2; section 11 at the next delivery from the Mac; section 10 and 12.3 with a temporary test catalog (supervisor prepares it). Log: `docs/releases/handtest-0.2.0.md`
- Open before `fertig` for US-018/US-019: how docs and manual test AKs count as completed in `scripts/trace.sh` (proposal to follow)
- Decision: Should the app reject a catalog with a duplicate source identifier (recommendation: yes, as an integrity rule)? Today only a delivery rule in the check chain.
- Later: Who checks the French texts, and is the review list needed as a spreadsheet file?

## Release 0.1.0 (completed)

- Merge of PR #3 by the PO (2026-12-09), CI `quality-gate` incl. WebKit green, production checked (same build as the tested preview)
- Manual test and retest on the iPhone passed by the PO; catalog and equivalent designations approved

## Release 2 (Approval 1 on 2026-12-10)

Procedure (PO decision, item 5): story by story on the working branch, one preview and one iPhone manual test per story, at the end one release PR to `main`. Order and parallelism: `docs/plan/release-2.md`.

### F-05 Robustness (step 1)

| Story | Title | Status | AKs total | AKs with test | Next step |
|---|---|---|---|---|---|
| US-014 | Page title per view | released (0.2.0) | 9 | 9 | – |
| US-015 | Check the catalog at runtime | released (0.2.0) | 9 | 9 | – |
| US-016 | Fallback for missing catalog texts | released (0.2.0) | 8 | 8 | – |
| US-017 | Maintenance items (actions, icon, comment) | released (0.2.0) | 5 | 5 | – |
| US-018 | Delivery via GitHub Actions and Wrangler (ADR-0010) | zurückgestellt (deferred, project closure 2026-12-29) | 17 | 13 | – |
| US-019 | Check chain on macOS, never falsely green | zurückgestellt (deferred, project closure 2026-12-29) | 7 | 5 | – |
| US-021 | Smoke test behind the access protection | zurückgestellt (deferred, project closure 2026-12-29) | 6 | 0 | – |
| US-023 | Secure delivery from the Mac (ADR-0013) | fertig (done; manual test AK-7 dropped, project closure 2026-12-29) | 13 | 13 | – |

### F-03 Offline, F-04 Equivalents, French check (steps 2–6)

| Story | Title | Status | AKs total | AKs with test | Next step |
|---|---|---|---|---|---|
| US-005 | Offline scaffold | released (0.2.0) | 8 | 8 | – |
| US-006 | Catalog available offline | released (0.2.0) | 12 | 12 | – |
| US-007 | Catalog version and offline status | released (0.2.0) | 9 | 9 | – |
| US-008 | Take over a new catalog version and app version | released (0.2.0) | 11 | 11 | – |
| US-009 | Equivalents in other standards | released (0.2.0) | 12 | 12 | – |
| US-010 | Filter by standards system | released (0.2.0) | 9 | 9 | – |
| US-011 | Compare two materials | zurückgestellt (deferred, project closure 2026-12-29) | 12 | 0 | – |
| US-012 | French review list | released (0.2.0; mechanics, review list generated) | 8 | 8 | human review of the French (PO decision) |
| US-013 | French as checked after approval | released (0.2.0; mechanics, review passed) | 6 | 6 | completion after the human review |
| US-020 | Detect that sign-in is required (ADR-0012) | released (0.2.0) | 9 | 9 | – |

Docs (changelog, manual test list, user manual, README) for steps 2–5 have been added.

Stability: The rare hangs of the offline tests in WebKit are fixed (cause: the header `Cross-Origin-Opener-Policy` in the test server triggers a process switch in Playwright WebKit that hangs under load; the test server no longer sends it, production unchanged). Also fixed: `deleteDatabase blocked` in `offline-us-006`. Full runs since then without a failure.

Note: The fixtures and tests for the check chain leave an E2E limit for filter response time at 250 ms (median, protection against gross regressions); the binding 100 ms measurement from US-010/AK-9 is in the unit performance test.

## Backlog from the review (notes, not blocking)

All items are scheduled in Release 2 as US-014 to US-017.

- Uniform fallback for missing catalog texts (symbol or identifier instead of key), relevant for a later server catalog
- `parseCatalog`: check references and uniqueness at runtime (for later runtime sources)
- Page title per view (WCAG 2.4.2, recommendation)
- Separate maskable app icon with a safe zone (affects only Android)
- Pin actions in CI by SHA
- Make the comment in `src/app/AppShell.tsx` more precise: on iPhones in portrait orientation the title is next to the switcher, not centered across the whole bar
