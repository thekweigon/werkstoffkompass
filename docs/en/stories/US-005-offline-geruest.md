---
id: US-005
titel: Offline scaffold – app starts without a network
feature: F-03
prioritaet: muss
status: released
nfr: [NFR-05, NFR-08, NFR-12]
---

# US-005: Offline scaffold – app starts without a network

> English version of [`docs/stories/US-005-offline-geruest.md`](../../stories/US-005-offline-geruest.md). The German file is the source.

**As a** skilled worker, **I want to** be able to open the app without a network, once I have opened it with a network, **so that** I am not faced with a browser error page in shop halls without reception.

## Acceptance criteria
- **AK-1:** **Given** the app has been opened at least once with a network and its service worker is active, **when** I open the app without a network or reload the page, **then** the header and language switcher of the app appear instead of a browser error page. (Until US-006 is delivered, the error message from US-001 AK-5 follows below.)
- **AK-2:** **Given** the app has been opened once with a network, **when** I open a detail address (`#/material/<id>`) directly without a network (freshly started home screen app), **then** the app interface loads and evaluates the address (US-003 AK-5).
- **AK-3:** **Given** the browser does not support service workers or registration fails (e.g. private mode, storage blocked), **when** I use the app with a network, **then** it works as in release 1 and shows no error message.
- **AK-4:** **Given** a new app version has been activated, **when** activation is complete, **then** the stored files of earlier versions have been removed, so that storage does not grow with every version.
- **AK-5:** **Given** no visit yet (empty storage), **when** I open the app for the first time over simulated 4G (1.6 Mbit/s, 150 ms), **then** the list is visible in at most 3 s (NFR-05); the service worker does not delay the first load.
- **AK-6:** **Given** the production build, **when** the size check runs, **then** the total of all delivered files, including the service worker, is at most 500 KB compressed (NFR-05).
- **AK-7:** **Given** the production build, **when** the check chain runs, **then** `dist/_headers` marks the service worker file as not to be cached, the Content Security Policy allows workers from the app's own origin, and the check fails on any deviation (meta CSP and headers stay in sync, ADR-0008).
- **AK-8:** **Given** requests to other origins or with a method other than GET, **when** the app makes them, **then** the service worker does not intercept them; only files from the app's own origin are stored.

## Notes / open questions
- PO decision (2026-12-09): The added edge-case AKs (AK-3, AK-4, AK-8) and NFR-12 are confirmed; the working-method gates from `docs/quality-goals.md` apply.
- INVEST: can be delivered independently (online, the app behaves like release 1), valuable (offline start), estimable, size M, testable with a blocked network (Chromium and WebKit).
- Dependency: none. US-006 builds on it. Updating the app version for the user is covered by US-008.
- Contradiction/adjustment: US-001 AK-5, US-003 AK-9 and NFR-10 apply unchanged to the case “no network and no stored version” (see US-006). Manual test item 2.6 in `docs/manual/handtest-iphone.md` (“no offline operation in release 1”) becomes outdated with this story and must be adjusted.
- Architecture: new ADR on the offline strategy needed (see F-03); the decision is the architect's, not the story's. The question of Playwright WebKit and service workers must be clarified in advance; if support is missing, the evidence for WebKit is replaced by the manual test on the iPhone and this is stated in the plan.
- Working method (lesson from release 1): preview address (branch preview) for each story branch; manual test on the iPhone with Safari and as a home screen app: 1) open once with a network, 2) airplane mode, 3) quit and restart the app, 4) open a detail address in airplane mode. WebKit tests locally before every push.
- Data protection: The app stores no personal data (only app files). The access protection in front of it (ADR-0012) processes email addresses at the hosting provider; the vision statement “GDPR not relevant” was adjusted accordingly on 2026-12-21 (PO decision, 2026-12-21, see NFR-04).
