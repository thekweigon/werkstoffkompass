---
id: US-020
titel: Detect that sign-in is required
feature: F-03
prioritaet: muss
status: released
nfr: [NFR-03, NFR-07, NFR-08, NFR-09, NFR-10, NFR-12, NFR-13]
---

# US-020: Detect that sign-in is required

> English version of [`docs/stories/US-020-anmeldung-noetig-erkennen.md`](../../stories/US-020-anmeldung-noetig-erkennen.md). The German file is the source.

**As an** invited person who uses the Material Compass behind the access protection (ADR-0012), **I want** the app to detect an expired sign-in and take me to the sign-in page **so that** I do not wrongly see “Offline” and continue to get new catalog versions and app versions.

## Acceptance criteria
- **AK-1:** **Given** a stored catalog and the sign-in has expired (the server responds to the catalog request with a redirect, e.g. to the sign-in page of the access protection), **when** the app checks in the background or via “Auf Aktualisierung prüfen” (Check for update) (US-008 AK-5), **then** the overview shows the note “Anmeldung nötig” (Sign-in required) in the status line with the button “Anmelden” (Sign in) instead of “Offline” or “Keine Verbindung” (No connection); the note is announced politely to VoiceOver (`aria-live="polite"`, focus remains unchanged), and the check ends after 10 s at the latest (NFR-10).
- **AK-2:** **Given** a stored catalog, **when** the server responds to the catalog request with status 401 or 403 or with an HTML page instead of catalog data, **then** the app also shows “Anmeldung nötig” with “Anmelden” instead of “Fehler beim Aktualisieren” (Error during update) (for these types of response, this story thus replaces US-008 AK-6; an invalid catalog in JSON format remains “Fehler beim Aktualisieren”).
- **AK-3:** **Given** one of the cases from AK-1 or AK-2, **when** the check ends, **then** the stored catalog remains unchanged, and list, search, filters and details can still be used (NFR-12, NFR-13).
- **AK-4:** **Given** no stored catalog and the sign-in has expired, **when** I open the app or open a detail address directly (US-003 AK-9), **then** within 10 s (NFR-10) the message “Anmeldung nötig” with “Anmelden” appears instead of “Keine Verbindung” with “Erneut versuchen” (Try again) (US-001 AK-5).
- **AK-5:** **Given** the note from AK-1, AK-2 or AK-4 and a network is available, **when** I choose “Anmelden”, **then** the app takes me to the sign-in page of the access protection (the navigation is not answered from storage by the service worker), and after signing in successfully I am back in the app on the overview.
- **AK-6:** **Given** I have signed in according to AK-5, **when** the app checks afterward, **then** it switches to a new catalog version or reports a new app version as in US-008, and the note “Anmeldung nötig” has disappeared.
- **AK-7:** **Given** no network (airplane mode), **when** the app checks, **then** it still shows “Offline” and not “Anmeldung nötig” (US-007 remains unchanged).
- **AK-8:** **Given** the note and the button “Anmelden”, **when** they are displayed, **then** they are available in German and French (US-004 AK-6, NFR-09), at least 44 × 44 CSS pixels in size, high in contrast in both modes (NFR-03, NFR-07), and cause no horizontal scrolling at 320 px and 200% text size; note and button have accessible names for assistive technology (automatic a11y test; VoiceOver in the manual test).
- **AK-9:** **Given** the note “Anmeldung nötig” is visible, **when** I choose “Anmelden” and the network has gone in the meantime, **then** I do not leave the app, but see “Offline” (US-007 AK-3), and the stored version remains usable (instead of a browser error page with no way back in the home screen app).

## Notes / open questions
- Basis: ADR-0012 section 3 (story proposal, behavior today) and section 5 (service token). Reason: With the service worker (release 2), an expired sign-in goes unnoticed.
- Creation commissioned by the PO on 2026-12-15. PO decision (2026-12-15): Release 2 (0.2.0) goes into production only after this story.
- PO decision (2026-12-15): The smoke test with a service token has been split off as US-021 (F-05). “Anmelden” without a network: the app stays open and shows “Offline” (AK-9). 401/403 count as “Anmeldung nötig”, as in ADR-0012.
- Freeze until Monday 2026-12-21, 13:00 (PO decision 2026-12-15): no delivery to production, no change to Cloudflare. A service token is created only after that; implementation and tests run locally against the test server.
- Tests: unit (redirect, 401/403, HTML 200 → “Anmeldung nötig”, stored version unchanged), E2E with the controllable test server in Chromium and WebKit (302, 401, HTML 200; then switch to a valid catalog for AK-6). The sign-in page itself is replaced in the test by a test page of the test server.
- **Manual test H8 (ADR-0012), acceptance by the PO, cannot be automated:** simulate an expired session, open the home screen app with a network; “Anmeldung nötig” appears, “Anmelden” leads to the sign-in and back, after that the current version is visible; VoiceOver announces the note. Before acceptance, additionally observe H4 to H7 from ADR-0012 (home screen app, switching to mail).
- **Comparison with other stories (checked 2026-12-15):**
  - US-001 AK-5/AK-7, US-003 AK-9, US-006 AK-5: apply unchanged to “no network”; with an expired sign-in, AK-4 of this story applies.
  - US-006 AK-8 (“no error message” when the background check fails) and US-007 AK-3: “Anmeldung nötig” is a status note like “Offline”, not an error message; US-006 AK-8 is not violated by this, but should be checked for it during the review.
  - US-008 AK-6: still applies to invalid catalog data, but no longer to 401/403/HTML (AK-2). US-008 AK-5 (announcement “Katalog ist aktuell” (Catalog is up to date) / “Neuer Katalogstand verfügbar” (New catalog version available) / “Keine Verbindung”) does not know “Anmeldung nötig” yet; AK-1 of this story covers the announcement.
  - US-005/US-006: The service worker answers navigations from storage (ADR-0009); AK-5 needs an exception for this (implementation: architecture decision by the developer; ADR-0012 names `login.html` or the sign-in endpoint of the access protection).
  - US-018 AK-5/AK-6 (smoke test): not part of this story, see US-021.
  - Vision (non-goal “sign-in”, “GDPR not relevant”) and F-03 scope limits (“no accounts, no personal data”): contradict the access protection in their wording. PO decision (2026-12-21): The access protection stays permanently; vision and F-03 have been adjusted (sign-in and accounts refer to the app, GDPR is relevant because of email addresses in the access protection). The app itself remains without accounts. Data protection obligations are still open with the PO and do not block this story.
- **Not part of the story:** A person whose address is not on the list sees the error page of the access protection; the app is then never loaded and cannot display anything.
- INVEST: depends on US-006 and US-008 (check, status line) and ADR-0012; can be delivered independently; estimable; testable (test server). **Size S to M** (app part in `src/catalog/`, `src/app/catalog/`, service worker); a further split is not necessary.
- Acceptance 2026-12-15: all AKs covered by tests (Chromium and WebKit), review without blockers. Finding F-2 (only Playwright WebKit under Linux: after “back” from the external sign-in page, IndexedDB hangs in the same tab; not an app error, evidence in `e2e/offline-us-020.spec.ts`) is checked in manual test 18.14 on the iPhone. Manual test H8 (section 18) after the freeze from 2026-12-21, 13:00.
- Manual test H8 (section 18) on the iPhone passed on 2026-12-21 (PO). Finding F-2 (item 18.14): not reproducible on the iPhone; canceling on the sign-in page leads back to the list with the note. F-2 therefore remains a peculiarity of Playwright WebKit under Linux, not an app error.
