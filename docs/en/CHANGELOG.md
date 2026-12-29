# Changelog

> English version of [`CHANGELOG.md`](../../CHANGELOG.md). The German file is the source.

Format based on [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), versioning based on [SemVer](https://semver.org/lang/de/).

The project is complete with 0.3.1; no further releases are planned.

## [0.3.1] - 2026-12-29

Closure release. It is not delivered; production stays on 0.3.0.

### Changed
- Delivery from the Mac secured (US-023, ADR-0013): the build gets an identifier (`build-id.json`). `deploy.sh` uploads only a build that matches the checked-out commit, and for production only the current `main` from GitHub (new setting `DEPLOY_MAIN_URL`). New guide [Delivery from the Mac](manual/auslieferung-mac.md); the hosting documentation describes the way it is done today.

### Project closure
- The Material Compass is not developed further and is kept only as the companion repo to the book; the repository is then archived (read-only).
- The open stories US-011, US-018, US-019 and US-021 are deferred. English and French stay beta.

## [0.3.0] - 2026-12-28

Third release: English as the third language.

### Added
- English as the third language of the app (US-022): devices set to English start in English; numbers and dates follow the English format rules. The texts have not yet been checked for technical accuracy (internally beta).
- English version of the documents in `docs/en/` with the same file names, entry point in `README.en.md`. German remains the source.

### Changed
- Unit and E2E tests run with a German device language by default; the header has a whole-pixel height even on two lines (US-022).
- With three languages the header stays on one line at 390 px (narrower language switcher buttons below 430 px); on very narrow devices (below 375 px) the composition table has more room (US-022).

### Fixed
- English element names and the column header “Element” no longer break inside the word at 320 px (US-022, US-003/AK-2, AK-10).

## [0.2.0] - 2026-12-21

Second release. It contains everything from the release candidate `0.2.0-rc.1` (see below) plus the changes since then. Manual test section 18 (“Anmeldung nötig” (Sign-in required), US-020) was passed on the iPhone on 2026-12-21.

### Added
- Access protection made permanent (PO decision 2026-12-21, ADR-0012): production and previews stay behind Cloudflare Access; vision, privacy and NFR-04 have been adapted. Icons and app description (`/icons/*`, `/manifest.webmanifest`) are exempt from the protection so that the compass icon appears on the home screen.
- Search with a dot (US-002, AK-12 to AK-15): A dot in the search counts only for material numbers (e.g. “1.4” finds numbers, and so does “1.4301”); edge cases are covered.
- Formatting rules per language (US-004, AK-11): The check chain fails if no number and date formats are known for a registered language. A new language therefore cannot format incorrectly without being noticed.
- Delivery via GitHub Actions and Wrangler (US-018, ADR-0010): workflow, scripts and checks are prepared; GitHub Actions is currently paused, and until further notice delivery is done from the product owner's Mac.
- Check chain on macOS (US-019): check stages run with the preinstalled shell and never again report a false green on an abort; a new check detects constructs that run only under Linux.
- Offline use (US-005, US-006): After being opened for the first time with a network connection, the app also starts without a network, also as a home screen app and with material addresses opened directly. For this, the app interface is held in the service worker (`sw.js`), and the catalog is saved on the device and displayed from there immediately at the start. Without a service worker or storage (e.g. private mode), the app works only with a network, as before. Decision: ADR-0009.
- Status line “Katalogstand: <Datum>” (Catalog as of: <date>) in the overview, with the notice “Offline – gespeicherter Stand” (Offline – saved version) if the last check failed because of the connection (US-007). The notice disappears without reloading when the network returns and is announced by VoiceOver.
- Notices about new versions (US-008): “Neuer Katalogstand verfügbar” (New catalog version available) with “Jetzt anzeigen” (Show now) (list, search, filters and scroll position stay until you tap) and “Neue Version verfügbar” (New version available) with “Jetzt neu laden” (Reload now). Without any action, the new catalog applies the next time the app is opened, and the new app version after the app has been closed completely.
- “Auf Aktualisierung prüfen” (Check for updates) (US-008): Checks by hand for a new catalog version; messages “Katalog ist aktuell” (Catalog is up to date), “Neuer Katalogstand verfügbar”, “Keine Verbindung” (No connection), “Fehler beim Aktualisieren” (Error while updating) with “Erneut versuchen” (Try again). A new version replaces the saved one only if it has been checked completely and without errors.
- Equivalents in other standards (US-009): The detail view shows equivalent designations separated by standards system, with the notice “Näherung ohne Gewähr, keine Gleichwertigkeitsaussage.” (Approximation without guarantee, not a statement of equivalence.), and refers to other materials with the same designation. Check stage 26 rejects unknown standards systems and duplicate combinations in the delivered catalog.
- Filter “Normsystem” (standards system) (US-010) in the overview, can be combined with search, group and element; included as a parameter in the address.
- Review tool for French texts (US-012, developers only): `node scripts/i18n-review.mjs list` creates an ordered review list of all French texts with the German source text under `docs/review/`; `--since-approval` only since the last approval.
- Approval check (US-013, developers only): For the status `released`, the check chain requires an approval note under `docs/review/` for the current text version and checks the documentation for outdated status statements. The app does not show a beta notice anywhere (test `e2e/us-013-no-beta.spec.ts`).
- New guard G15 (US-005): Offline tests may not control the network via Playwright, only via the test server. New development dependency `fake-indexeddb` (tests only).
- Page title per view (US-014): The tab overview and history in Safari now show “Werkstoffübersicht – Werkstoffkompass” (Material overview – Material Compass), for a material e.g. “1.4301 X5CrNi18-10 – Werkstoffkompass”, for an unknown material “Werkstoff nicht gefunden – Werkstoffkompass” (Material not found – Material Compass). The title changes with the language (French: “Liste des matériaux – Werkstoffkompass”) and, while loading or on a loading error, reads “Werkstoffkompass” or “Werkstoff – Werkstoffkompass” (Material – Material Compass). This makes the change of page easier to recognize for screen readers.
- Maskable app icon (US-017): separate icons in 192 and 512 pixels for platforms that crop icons (above all Android). The icon on the iPhone home screen remains unchanged.
- New check stages (US-017): Stage 27 checks app icons and manifest, stage 28 checks that all actions in the CI workflows are pinned to a fixed commit.
- New guard G14 (US-016): Catalog texts (group and element names) may be read only via the central function.
- Detect that sign-in is required (US-020): If the sign-in at the access protection expires (redirect, 401/403 or sign-in page instead of the catalog), the app shows “Anmeldung nötig – gespeicherter Stand” (Sign-in required – saved version) with the button “Anmelden” (Sign in) instead of “Offline” or “Fehler beim Aktualisieren”; also with “Auf Aktualisierung prüfen”. The saved catalog can still be used unchanged. Without a saved version, “Anmeldung nötig” appears instead of “Keine Verbindung”. “Anmelden” leads to the sign-in page and then back to the app; without a network, the app stays open and shows “Offline”. German and French, VoiceOver announces the notice politely. The service worker answers only this navigation (`./?login`) network first; it never answers paths under `cdn-cgi/` from storage, and after the sign-in it immediately looks for a new app version. After the sign-in, “Neue Version verfügbar” can appear although the new code is already running. **Note for preview devices (manual test H8):** Devices with the previous preview version (old service worker) do not get out of an expired session by themselves. Before revoking a session, open preview devices once with a valid session until the new version has been adopted; otherwise delete the home screen app and add it again. Production (0.1.0, without a service worker) is not affected.

### Changed
- The catalog is checked completely when it is loaded (US-015): References (group, source) and uniqueness (identifiers, numbers, elements, order) are now also checked in the app. A contradictory catalog is not displayed but leads to the error message with “Erneut versuchen”. The demo catalog passes the check; nothing changes for users. In the delivery contract, rules are separated into integrity rules (app and check stage 26) and delivery rules (check stage 26 only); each one has an identifier in the error message.
- If a name is missing in the selected language, the app consistently shows the German text (with language markup for VoiceOver) and, if that is missing too, the identifier or the element symbol, never a technical key (US-016).
- CI: `actions/checkout` and `actions/setup-node` are pinned by commit SHA (US-017). Updated manually for each release, see README.

### Fixed
- Composition table: The content value no longer wraps awkwardly (column widths of the element table, US-003, manual test 6.7; retest passed 2026-12-12).

### Documentation
- User manual section 14 “Anmeldung nötig”, manual test section 18, hosting guide “Abgelaufene Sitzung” (Expired session) (US-020).
- README: check stages 27 and 28, guard G14, procedure for updating the actions; manual test list extended by section 8; release checklist in the playbook extended by “Update actions”.
- Vision, privacy and NFR-04 adapted to the permanent access protection; playbook for the PO.
- US-020: Finding F-2 (IndexedDB hanging after “Zurück” (Back) from the sign-in page) is a peculiarity of Playwright WebKit under Linux; not reproducible on the iPhone (manual test 18.14).
- French review list for the text version `3c65e40c06be` (116 lines): `docs/review/fr-pruefliste-3c65e40c06be.md` (US-012).
- Release notes `docs/releases/0.2.0.md`.

### Known limitations
- French is beta until it has been checked by a human (US-012/US-013); the app shows no notice.
- The VoiceOver manual test (sections 3 and 15) follows after the release (PO decision 2026-12-10).
- US-018: The first run of GitHub Actions is still pending (AK-9); until further notice, delivery is done from the PO's Mac. US-019: AK-6 and AK-7 (documentation, Mac manual test passed 2026-12-12) are not yet recorded as completed in `scripts/trace.sh`.
- US-011 (compare materials) is postponed, US-021 (smoke test behind the access protection) follows after the release.
- The catalog still consists of demo data without guarantee.

## [0.2.0-rc.1] - 2026-12-16

**Release candidate, preview only. Production stays at 0.1.0.** Functionally complete candidate for 0.2.0; it is delivered only to the preview. No tag, no merge to `main`.

### Added
- Search with a dot (US-002, AK-12 to AK-15): A dot in the search counts only for material numbers (e.g. “1.4” finds numbers, and so does “1.4301”); edge cases are covered.
- Formatting rules per language (US-004, AK-11): The check chain fails if no number and date formats are known for a registered language. A new language therefore cannot format incorrectly without being noticed.
- Delivery via GitHub Actions and Wrangler (US-018, ADR-0010): workflow, scripts and checks are prepared; GitHub Actions is currently paused, and until further notice delivery is done from the product owner's Mac.
- Check chain on macOS (US-019): check stages run with the preinstalled shell and never again report a false green on an abort; a new check detects constructs that run only under Linux.
- Offline use (US-005, US-006): After being opened for the first time with a network connection, the app also starts without a network, also as a home screen app and with material addresses opened directly. For this, the app interface is held in the service worker (`sw.js`), and the catalog is saved on the device and displayed from there immediately at the start. Without a service worker or storage (e.g. private mode), the app works only with a network, as before. Decision: ADR-0009.
- Status line “Katalogstand: <Datum>” (Catalog as of: <date>) in the overview, with the notice “Offline – gespeicherter Stand” (Offline – saved version) if the last check failed because of the connection (US-007). The notice disappears without reloading when the network returns and is announced by VoiceOver.
- Notices about new versions (US-008): “Neuer Katalogstand verfügbar” (New catalog version available) with “Jetzt anzeigen” (Show now) (list, search, filters and scroll position stay until you tap) and “Neue Version verfügbar” (New version available) with “Jetzt neu laden” (Reload now). Without any action, the new catalog applies the next time the app is opened, and the new app version after the app has been closed completely.
- “Auf Aktualisierung prüfen” (Check for updates) (US-008): Checks by hand for a new catalog version; messages “Katalog ist aktuell” (Catalog is up to date), “Neuer Katalogstand verfügbar”, “Keine Verbindung” (No connection), “Fehler beim Aktualisieren” (Error while updating) with “Erneut versuchen” (Try again). A new version replaces the saved one only if it has been checked completely and without errors.
- Equivalents in other standards (US-009): The detail view shows equivalent designations separated by standards system, with the notice “Näherung ohne Gewähr, keine Gleichwertigkeitsaussage.” (Approximation without guarantee, not a statement of equivalence.), and refers to other materials with the same designation. Check stage 26 rejects unknown standards systems and duplicate combinations in the delivered catalog.
- Filter “Normsystem” (standards system) (US-010) in the overview, can be combined with search, group and element; included as a parameter in the address.
- Review tool for French texts (US-012, developers only): `node scripts/i18n-review.mjs list` creates an ordered review list of all French texts with the German source text under `docs/review/`; `--since-approval` only since the last approval.
- Approval check (US-013, developers only): For the status `released`, the check chain requires an approval note under `docs/review/` for the current text version and checks the documentation for outdated status statements. The app does not show a beta notice anywhere (test `e2e/us-013-no-beta.spec.ts`).
- New guard G15 (US-005): Offline tests may not control the network via Playwright, only via the test server. New development dependency `fake-indexeddb` (tests only).
- Page title per view (US-014): The tab overview and history in Safari now show “Werkstoffübersicht – Werkstoffkompass” (Material overview – Material Compass), for a material e.g. “1.4301 X5CrNi18-10 – Werkstoffkompass”, for an unknown material “Werkstoff nicht gefunden – Werkstoffkompass” (Material not found – Material Compass). The title changes with the language (French: “Liste des matériaux – Werkstoffkompass”) and, while loading or on a loading error, reads “Werkstoffkompass” or “Werkstoff – Werkstoffkompass” (Material – Material Compass). This makes the change of page easier to recognize for screen readers.
- Maskable app icon (US-017): separate icons in 192 and 512 pixels for platforms that crop icons (above all Android). The icon on the iPhone home screen remains unchanged.
- New check stages (US-017): Stage 27 checks app icons and manifest, stage 28 checks that all actions in the CI workflows are pinned to a fixed commit.
- New guard G14 (US-016): Catalog texts (group and element names) may be read only via the central function.
- Detect that sign-in is required (US-020): If the sign-in at the access protection expires (redirect, 401/403 or sign-in page instead of the catalog), the app shows “Anmeldung nötig – gespeicherter Stand” (Sign-in required – saved version) with the button “Anmelden” (Sign in) instead of “Offline” or “Fehler beim Aktualisieren”; also with “Auf Aktualisierung prüfen”. The saved catalog can still be used unchanged. Without a saved version, “Anmeldung nötig” appears instead of “Keine Verbindung”. “Anmelden” leads to the sign-in page and then back to the app; without a network, the app stays open and shows “Offline”. German and French, VoiceOver announces the notice politely. The service worker answers only this navigation (`./?login`) network first; it never answers paths under `cdn-cgi/` from storage, and after the sign-in it immediately looks for a new app version. After the sign-in, “Neue Version verfügbar” can appear although the new code is already running. **Note for preview devices (manual test H8):** Devices with the previous preview version (old service worker) do not get out of an expired session by themselves. Before revoking a session, open preview devices once with a valid session until the new version has been adopted; otherwise delete the home screen app and add it again. Production (0.1.0, without a service worker) is not affected.

### Changed
- The catalog is checked completely when it is loaded (US-015): References (group, source) and uniqueness (identifiers, numbers, elements, order) are now also checked in the app. A contradictory catalog is not displayed but leads to the error message with “Erneut versuchen”. The demo catalog passes the check; nothing changes for users. In the delivery contract, rules are separated into integrity rules (app and check stage 26) and delivery rules (check stage 26 only); each one has an identifier in the error message.
- If a name is missing in the selected language, the app consistently shows the German text (with language markup for VoiceOver) and, if that is missing too, the identifier or the element symbol, never a technical key (US-016).
- CI: `actions/checkout` and `actions/setup-node` are pinned by commit SHA (US-017). Updated manually for each release, see README.

### Fixed
- Composition table: The content value no longer wraps awkwardly (column widths of the element table, US-003, manual test 6.7; retest passed 2026-12-12).

### Documentation
- User manual section 14 “Anmeldung nötig”, manual test section 18 (H8), hosting guide “Abgelaufene Sitzung” (Expired session) (US-020).
- README: check stages 27 and 28, guard G14, procedure for updating the actions; manual test list extended by section 8 (release 2); release checklist in the playbook extended by “Update actions”.
- US-015 and US-016 normally have no visible change and no manual test of their own. The planned throwaway preview branches are dropped (only the working branch can be pushed from the cloud); covered by E2E tests in Chromium and WebKit.
- French review list for the text version `3c65e40c06be` (116 lines) created: `docs/review/fr-pruefliste-3c65e40c06be.md` (US-012). The check by a human is still pending.
- Release note `docs/releases/0.2.0-rc.1.md`.

### Known limitations (release candidate)
- French is beta until it has been checked by a human (US-012/US-013); the app shows no notice.
- Manual test section 18 (US-020, H8) and finding F-2 (item 18.14) are open; they follow after the freeze until 2026-12-21, 13:00. The VoiceOver manual test (sections 3, 15) follows after the release.
- US-018: The first run of GitHub Actions is still pending (AK-9), as is the documentation (AK-15 to AK-17). US-019: AK-6 and AK-7 are not yet recorded as completed in `scripts/trace.sh`. US-021 (smoke test behind the access protection) is not implemented. US-011 (compare materials) is postponed.
- Preview devices with an older preview version (old service worker) do not get out of an expired session by themselves: open them once with a valid session beforehand, or delete the home screen app and add it again.
- The catalog still consists of demo data without guarantee.

## [0.1.0] - 2026-12-09

### Added
- Material Compass release 1 (web app/PWA for the iPhone):
  - US-001 Material overview: list of all materials (number, short name, group), sorted by group and number; loading notice, error message with “Erneut versuchen” (Try again), notice “Katalog ist leer” (Catalog is empty); an entry opens the details.
  - US-002 Search and filter: search by material number, short name and equivalent designation (ignores upper/lower case, spaces, dots, hyphens); filters by material group and alloying element (combined with AND); number of results via a live region; “Keine Treffer” (No results) with reset.
  - US-003 Material details: metadata, equivalent designations (if available), element table with content (range, ≤, ≥, fixed value, balance), source and the notice “Demodaten ohne Gewähr” (Demo data without guarantee); a separate address for each material (hash routing), going back keeps search, filters and scroll position; “Werkstoff nicht gefunden” (Material not found).
  - US-004 Language: German and French, switcher without reloading, the choice is saved, start language according to the device language, `lang` attribute, number format according to the app language; further languages through new files in `src/i18n/locales/` alone.
  - Dark mode according to the device setting, home screen app (manifest, icons), accessibility according to WCAG 2.2 AA (VoiceOver labels, touch targets at least 44 × 44 pixels).
- Demo catalog `public/data/catalog.json` (schema v1): 41 materials (14 steels, 14 stainless steels, 13 aluminum alloys), delivery contract and description of sources under `docs/data/`.
- Hosting preparation for Cloudflare Pages (ADR-0008): security headers and cache rules in `public/_headers`, Node version 22 via `.nvmrc`, setup guide `docs/manual/hosting-cloudflare.md`.
- Documentation: user manual `docs/manual/bedienung.md`, manual test checklist, developer README.
- Playbook for product owners (`docs/playbook-product-owner.md`): briefings, clarifying questions, approvals, release cut, acceptance, pitfalls.
- `scripts/worktree-setup.sh`: links `node_modules` and `.venv` in agent worktrees.
- `scripts/check.sh`: selection of stages (`scripts/check.sh 10 30`), `--list`, run time per stage.
- README: checklist “Before you start” (Git identity, license, data rights, languages).
- CLAUDE.md: rules for parallel work in the team, testing rules, AI and ML in the product, briefings.

### Checked
- Manual test on the iPhone according to the checklist (`docs/manual/handtest-iphone.md`) passed by the product owner (2026-12-09), retest after the review corrections passed. WebKit is checked locally and in CI.

### Fixed
- Going back to the list restores the scroll position robustly also in WebKit and with content that grows late, including the return to the top of the list (US-003).
- Words in the composition table and in the general information no longer break in the middle; table columns with percentage widths instead of fixed widths so that they stay readable with large text (US-003).
- Detail view, header and language switcher no longer overflow horizontally at 320 px and 200% text (US-003, US-004).

### Known limitations (release 1)
- French is beta: the texts have not been checked by a subject-matter expert yet (no notice in the app).
- The catalog consists of demo data without guarantee; the product owner approved equivalent designations and the catalog for release 1 through a plausibility check, but limits and designations were not individually checked against standards (`docs/data/katalog-quellen.md`).
- Can be used online only; there is no offline operation. (Outdated from 0.2.0, see above.)
- The source of a material is displayed only as text (no link).

### Changed
- `/deliver` phase 3: mandatory content of every worktree assignment, merging the work via cherry-pick, final full run without parallel load.
- `architect`: fast check chain in stages; self-check of the plan (one writer per file, generated files, split from size L); decide on multiple languages early.
- `requirements-analyst`: proposal for splitting large stories, decisions with the date in the story.
- Developer agents: worktree rules.
- `bin/new-project`: runs on macOS and Linux, checks the Git identity.
