---
id: US-008
titel: Switch to a new catalog version and a new app version
feature: F-03
prioritaet: soll
status: released
nfr: [NFR-03, NFR-07, NFR-09, NFR-10, NFR-13]
---

# US-008: Switch to a new catalog version and a new app version

> English version of [`docs/stories/US-008-aktualisierung-katalog-app.md`](../../stories/US-008-aktualisierung-katalog-app.md). The German file is the source.

**As a** skilled worker, **I want to** notice when a new catalog version or a new app version is available and decide for myself when to switch **so that** the list is not swapped out from under my fingers in the middle of my work.

## Acceptance criteria
- **AK-1:** **Given** a new catalog version was stored in the background (US-006 AK-7), **when** I open the app the next time, **then** it shows the new version (list, details, catalog version).
- **AK-2:** **Given** a new catalog version was stored during my session, **when** I look at the overview, **then** a note “Neuer Katalogstand verfügbar” (New catalog version available) appears with the button “Jetzt anzeigen” (Show now); without any action on my part, the list, search, filters and scroll position do not change.
- **AK-3:** **Given** the note from AK-2 is visible, **when** I choose “Jetzt anzeigen”, **then** the new version appears without reloading the page, the note disappears and the search is kept; a filter value that is set but no longer contained in the new catalog is reset.
- **AK-4:** **Given** I have a detail view open and the new version no longer contains this material, **when** I switch to the new version, **then** “Werkstoff nicht gefunden” (Material not found) appears with a button to the overview (US-003 AK-8).
- **AK-5:** **Given** the overview with a network, **when** I choose “Auf Aktualisierung prüfen” (Check for update), **then** the server is queried and the result is announced to VoiceOver: “Katalog ist aktuell” (Catalog is up to date), “Neuer Katalogstand verfügbar” or “Keine Verbindung” (No connection); the check ends after 10 s at the latest (NFR-10).
- **AK-6:** **Given** the check according to AK-5 returns an invalid or incomplete catalog, **when** the check ends, **then** the stored version remains unchanged, and the message states an error during the update, with “Erneut versuchen” (Try again) (NFR-13).
- **AK-7:** **Given** a new app version is available, **when** I am in the app, **then** a note “Neue Version verfügbar” (New version available) appears with the button “Jetzt neu laden” (Reload now); the app does not reload by itself while I am working.
- **AK-8:** **Given** the note from AK-7, **when** I choose “Jetzt neu laden”, **then** the new version starts, the language choice is kept (US-004 AK-7), and the note is gone.
- **AK-9:** **Given** a new app version is available and I ignore the note, **when** I quit the app completely and open it again, **then** the new version runs.
- **AK-10:** **Given** the notes and buttons, **when** they are displayed, **then** they are available in German and French (US-004 AK-6, NFR-09), at least 44 × 44 CSS pixels in size, operable with VoiceOver and high in contrast in both modes (NFR-03, NFR-07); they do not cover any controls and cause no horizontal scrolling at 320 px and 200% text size.
- **AK-11:** **Given** the catalog is loading, cannot be loaded or is empty, **when** the respective view appears, **then** the notes from AK-2 and AK-7 do not appear there.

## Notes / open questions
- PO decision (2026-12-09): The added edge-case AKs (AK-3, AK-4, AK-6, AK-9, AK-11) and NFR-13 are confirmed.
- INVEST: size M; requires US-006; independent of US-007. The note in AK-5 does not necessarily use the offline status from US-007, but can use the same status line.
- PO decision (2026-12-09): New app version: note “Neue Version verfügbar” with a button; the new version runs at the latest after the next complete restart; no forced reload.
- PO decision (2026-12-09): Catalog version: background check, switch the next time the app is opened or via the note “Jetzt anzeigen”, manual check possible (concept from US-006).
- Note: On iOS, a new service worker version only becomes active when no app instance of the old one is open anymore; AK-9 must therefore be checked in the manual test (swipe the app away in the app switcher, open it again).
- Working method (lesson from release 1): preview: change the catalog or app version on the branch and observe the notes on the iPhone; manual test: note appears, session stays unchanged, switch via button, switch via restart.
