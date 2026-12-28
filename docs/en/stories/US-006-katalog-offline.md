---
id: US-006
titel: Catalog available offline
feature: F-03
prioritaet: muss
status: released
nfr: [NFR-05, NFR-08, NFR-10, NFR-12, NFR-13]
---

# US-006: Catalog available offline

> English version of [`docs/stories/US-006-katalog-offline.md`](../../stories/US-006-katalog-offline.md). The German file is the source.

**As a** skilled worker, **I want to** use the most recently loaded catalog without a network as well **so that** search, filters and details work in the shop hall just as they do in the office.

## Acceptance criteria
- **AK-1:** **Given** a valid catalog has been loaded with a network, **when** I open the app without a network, **then** the overview shows the same catalog (same number of materials as before) without an error message, and the list is visible in at most 3 s (NFR-12).
- **AK-2:** **Given** the app is open without a network, **when** I search and filter (search term, material group, alloying element), **then** search and filters behave as they do online (US-002).
- **AK-3:** **Given** the app is without a network, **when** I open a detail address directly or tap an entry, **then** the detail view appears with metadata, element table and data source (US-003 AK-1, AK-2, AK-5, AK-7).
- **AK-4:** **Given** the app is without a network, **when** I change the language, **then** all texts, including catalog texts, switch without a network (US-004 AK-2).
- **AK-5:** **Given** no catalog has been stored yet (first start without a network, or storage cleared by the system), **when** I open the app, **then** the error message with “Erneut versuchen” (Try again) appears within 10 s (US-001 AK-5, NFR-10), not an empty list.
- **AK-6:** **Given** a stored version is available and the network is slow or hangs, **when** I open the app, **then** the list appears in at most 3 s, without waiting for the network to respond.
- **AK-7:** **Given** a stored version is available and the server delivers a catalog with different content, **when** I open the app with a network, **then** the new catalog is loaded in the background, checked (US-015) and stored without any change to the list, search, filters or scroll position of the current session; the new version applies from the next time the app is opened (display and manual switch: US-008).
- **AK-8:** **Given** loading the new catalog fails or returns something invalid (network drops during loading, HTTP error, format error, unknown major schema version), **when** I use the app, **then** the stored version remains unchanged and intact, and no error message appears (NFR-13).
- **AK-9:** **Given** the server's catalog has the same content as the stored one, **when** I open the app with a network, **then** nothing is stored again and nothing is displayed.
- **AK-10:** **Given** storage is blocked, full or deleted by the system, **when** I open the app with a network, **then** it works as in release 1 (catalog directly from the server) without an error message.
- **AK-11:** **Given** the stored catalog is damaged or has a major schema version that this app version does not know, **when** I open the app, **then** it is discarded and the catalog is loaded according to the rules of US-001 (with a network: list; without a network: error message according to AK-5).
- **AK-12:** **Given** a catalog is stored, **when** the size check of the check chain runs, **then** the size budget from NFR-05 is still met and the stored volume is no more than the delivered files (NFR-12).

## Notes / open questions
- PO decision (2026-12-09): The added edge-case AKs (AK-5, AK-6, AK-8 to AK-11) as well as NFR-12 and NFR-13 are confirmed; the working-method gates apply.
- INVEST: depends on US-005 (service worker) and US-015 (check before storing), after that it stands on its own; size M (upper limit; if necessary, it could be split into “read offline” AK-1 to AK-6, AK-10, AK-12 and “background update” AK-7 to AK-9, AK-11).
- PO decision (2026-12-09): The catalog is separate from the app version. The stored version appears immediately; in the background, a check for a new version is made every time the app is opened with a network; the new version applies the next time the app is opened or via “Jetzt anzeigen” (Show now) (US-008). The server version is authoritative, even if a delivery is withdrawn.
- Note: A new version is detected via the content (not only via `catalogVersion`), because there can be several deliveries on the same day (example: new delivery on 2026-12-09). The architect decides on the implementation.
- Contradiction/adjustment: Tests for US-001 AK-5/AK-7 and US-003 AK-9 will in future explicitly simulate “no stored version”; manual test items 1.8 and 2.6 in `docs/manual/handtest-iphone.md` must be changed (with a stored version the list appears, without one the error message).
- iOS can remove a web app's stored data when storage runs low or after a longer period without use; this behavior is to be observed in the manual test and is covered by AK-5 and AK-10. There is no promise that data “stays stored forever”.
- Working method (lesson from release 1): preview and manual test early: load the catalog with a network, airplane mode, restart the app (Safari and home screen), search/filters/details in airplane mode; put a catalog change on the preview address and observe the background update. Check cellular with weak reception (AK-6).
