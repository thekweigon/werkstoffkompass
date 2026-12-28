# Manual test log release 0.2.0 (iPhone)

> English version of [`docs/releases/handtest-0.2.0.md`](../../releases/handtest-0.2.0.md). The German file is the source.

Checklist: `docs/manual/handtest-iphone.md` · Tester: PO · Entered by the supervisor according to the PO's information

- Test installation: preview https://<branch>.<projekt>.pages.dev
- Version/commit: 006b00c · Date: 2026-12-10 · Device/iOS: iPhone (version not specified)

Result per item: ✅ OK · ❌ error · ➖ not implemented/not testable · open = not yet checked

## 1. Start in the browser and catalog (US-001)

| # | Result | Comment |
|---|---|---|
| 1.1–1.7 | ✅ | |
| 1.8 | ✅ | After the website data is deleted, Safari closes the tab and address. When the link is opened again in airplane mode, Safari shows its own note about airplane mode. This is expected: Without a previous visit nothing is saved, the app cannot start. The app message “Erneut versuchen” (Try again) only appears if the app is saved but the catalog is not. The automatic test covers this. Check item will be adapted to the offline behavior. |
| 1.9 | open | Substitute check: airplane mode off, open the link again → list appears |
| 1.10 | ✅ | |

## 2. Home Screen app

| # | Result | Comment |
|---|---|---|
| 2.1–2.5 | ✅ | |
| 2.6 | ✅ | The catalog remains available in airplane mode. This is the desired offline behavior (US-005, US-006). On iOS, the Home Screen app has its own storage; “Website-Daten löschen” (delete website data) in Safari does not empty it. Check item will be adapted. |

## 3. VoiceOver

| # | Result | Comment |
|---|---|---|
| 3.x | ➖ | PO decision (2026-12-10): The PO does the VoiceOver checks (sections 3 and 15) after the release with the finished version. Findings from them come as a correction in a follow-up release. |

## 4. Dark mode

| # | Result | Comment |
|---|---|---|
| 4.x | ✅ | all items OK |

## 5. French

| # | Result | Comment |
|---|---|---|
| 5.x | open | Postponed by the PO (2026-12-10). |

## 6. Search and details (US-002, US-003)

| # | Result | Comment |
|---|---|---|
| 6.1–6.6, 6.8 | ✅ | |
| 6.7 | ❌ | Content min.–max. with two decimal places each (e.g. “0,15 – 0,25”) wraps although the line would have room. Cause: fixed column widths, the symbol column is too wide at 28%, the content column too narrow. Will be corrected (US-003). **Retest 2026-12-12 on preview 7d0700c: ✅** (C22 “0,17 – 0,24” and 16MnCr5 “0,14 – 0,19” on one line). |
| 6.3/search | Question | Search “1.4” also shows 1.7225 (42CrMo4). Cause: According to US-002/AK-1 and AK-2, the search also finds equivalent designations, periods are ignored. “1.4” becomes “14” and is contained in AISI “4140”. This matches the specification but is surprising. PO decision (2026-12-10): option A. A search term with a period searches only in material numbers, from the beginning; without a period the search stays as before. Implementation as a change to US-002 in release 2. **Retest 2026-12-12 on preview 7d0700c: ✅** (“1.4” 14 results without 1.7225; “14” finds 1.7225; “1.9” no results with reset; “1.4” + AISI combined with AND). |
| 6.9 | ✅ | Checked in Safari via direct link `#/material/1.4301` (no address is visible in the Home Screen app) |
| 6.10 | ✅ | Checked in Safari via direct link `#/material/9.9999` |

## 7. General impression

| # | Result | Comment |
|---|---|---|
| 7.x | ✅ | |

## 8. Release 2, step 1 (US-014, US-017)

| # | Result | Comment |
|---|---|---|
| 8.x (except 8.5, 8.8) | ✅ | |
| 8.5 | ➖ | skipped (VoiceOver, after the release, PO decision) |
| 8.8 | ➖ | Skipped by the PO. |

## 9. Release 2: Offline (US-005, US-006)

| # | Result | Comment |
|---|---|---|
| 9.x | ✅ | |

## 10. to 12. New versions (US-008)

Paused (PO decision, 2026-12-10, option A). Since the evening of 2026-12-10, Cloudflare has not been deploying any new versions. Cause: The Git connection of Cloudflare Pages had failed (the Cloudflare app could not be authorized at GitHub). To be continued as soon as the connection works again.


### Partial result section 10 (2026-12-12, preview with test catalog 8505206, Safari)

Test catalog: catalog version 2026-12-10, material 1.4462 removed (only material with a UNS designation).

| # | Result | Comment |
|---|---|---|
| 10.1 | ✅ | Search “1.4”, standards system UNS |
| 10.2 | ✅ | |
| 10.3 | ✅ | UNS filter reset |
| 10.4 | ✅ | Made up for with step B (3c4b3f8, catalog 2026-12-11 without C22/1.0402): detail page C22 open, “Jetzt anzeigen” (Show now) → “Werkstoff nicht gefunden” (Material not found) with “Zur Übersicht” (To the overview) |
| 10.5 | ✅ | 2026-12-14: step B (3c4b3f8) deployed again onto an open page with version C; notes ignored, Safari swiped away and opened again → catalog version 2026-12-11 without a note |
| 10.6 | ➖ | Skipped (loading, error and empty state can hardly be produced by hand; covered by E2E tests) |

### Partial result section 11 (2026-12-12, step B 3c4b3f8 with app marker, Safari)

| # | Result | Comment |
|---|---|---|
| 11.1 | ✅ | Note “Neue Version verfügbar” (New version available), no automatic reload (together with “Neuer Katalogstand verfügbar” (New catalog version available)) |
| 11.2 | ✅ | French stays after “Jetzt neu laden” (Reload now) |
| 11.3 | ✅ | 2026-12-14, like 10.5: new version active after swiping away, without “Jetzt neu laden” |
| 11.4 | ✅ | 2026-12-16, preview 0.2.0-rc.1 (7a6c492): no “Neue Version verfügbar” after deleting the website data |
| 11.5 | ✅ | Catalog available offline after the update |

### Partial result section 12 (2026-12-12, preview 7d0700c)

| # | Result | Comment |
|---|---|---|
| 12.1 | ✅ | |
| 12.2 | ✅ | |
| 12.3 | ✅ | 2026-12-14, after step B was deployed again: “Neuer Katalogstand verfügbar” |

## 13. Status line “Katalogstand” (Catalog as of) (US-007)

Preview version 7d0700c, Safari, 2026-12-12.

| # | Result | Comment |
|---|---|---|
| 13.1 | ✅ | |
| 13.2 | ✅ | |
| 13.3 | ✅ | |
| 13.4 | ✅ | |
| 13.5 | ✅ | |
| 13.6 | ➖ | Skipped (error case can hardly be produced by hand; covered by E2E tests) |

## 14. Standards system filter and equivalents (US-010, US-009)

Preview version 7d0700c, Safari and Home Screen app (14.4), 2026-12-12.

| # | Result | Comment |
|---|---|---|
| 14.1 | ✅ | |
| 14.2 | ✅ | |
| 14.3 | ✅ | |
| 14.4 | ✅ | |
| 14.5 | ✅ | |
| 14.6 | ✅ | |
| 14.7 | ✅ | |
| 14.8 | ✅ | |
| 14.9 | ✅ | |
| 14.10 | ✅ | |
| 14.11 | ✅ | |

## 15. VoiceOver

➖ After the release with the finished version (PO decision, 2026-12-10).

## 16. Display (US-007, US-008, US-009, US-010)

Preview version 7d0700c, Safari, largest text size or zoom 200%, light and dark, de and fr, 2026-12-12.

| # | Result | Comment |
|---|---|---|
| 16.1 | ✅ | |
| 16.2 | ✅ | |
| 16.3 | ✅ | |
| 16.4 | ✅ | |

## Release candidate 0.2.0-rc.1 (2026-12-16)

- Deployment from the PO's Mac: commit `7a6c4923e3eac18681dd61f2cfce63e1c0ffd670`, hash address `<hash>`, alias preview. Build on the Mac identical to the Linux build of the same commit (`index-BsIHU4w3.js`, `index-DFb18g3H.css`); full check on Linux green at this version.
- Short test by the PO on the iPhone, everything ✅: catalog version December 9, 2026 and C22 available again (test catalog B removed), 11.4, search with a period, equivalents, airplane mode (“Offline – gespeicherter Stand” (Offline – saved version)), French, compass icon on the Home Screen after the exception for `/icons/*` and `/manifest.webmanifest` (ADR-0012 H7).
- Section 18 (US-020 H8, incl. 18.14 finding F-2) passed on 2026-12-21. VoiceOver (section 15) remains open, deliberately after the release.

## 18. Sign-in required (US-020, ADR-0012 H8) – 2026-12-21

Preview 0.2.0-rc.1 (commit `7a6c492`), iPhone, Home Screen app and Safari; session revoked in Cloudflare Zero Trust each time (takes effect for all applications behind the access protection).

| # | Result | Remark |
|---|---|---|
| 18.1 | ✅ | “Anmeldung nötig – gespeicherter Stand” (Sign-in required – saved version) with “Anmelden” (Sign in), not “Offline” |
| 18.2 | ✅ | Search, filters, detail usable |
| 18.3 | ✅ | |
| 18.4 | ✅ | VoiceOver |
| 18.5 | ✅ | Sign-in with email code, return to the overview |
| 18.6 | ➖ | Observation: redirect back **without** `?login` |
| 18.7 | ✅ | |
| 18.8 | ✅ | Full screen stays |
| 18.9 | ✅ | |
| 18.10 | ✅ | |
| 18.11 | ✅ | |
| 18.12 | ✅ | |
| 18.13 | ✅ | French |
| 18.14 | ✅ | Finding F-2 not reproducible on the iPhone: canceling on the sign-in page leads back to the list with the note |

Result: Section 18 passed (PO, 2026-12-21). Only VoiceOver section 15 remains open (after the release, PO decision 2026-12-10).

## Production 0.2.0 (2026-12-21)

Delivered from the PO's Mac at 16:56 from tag `v0.2.0`, behind Cloudflare Access. PO check on the iPhone:

| Check item | Result |
|---|---|
| Sign-in, new version taken over | ✅ |
| “Katalogstand” (catalog version) and the filter “Normsystem” (standards system) visible (version 0.2.0 recognizable) | ✅ |
| Search “1.4”, material with equivalents and the note “Näherung ohne Gewähr” (approximation without guarantee) | ✅ |
| Offline: Home Screen app in airplane mode shows “Offline – gespeicherter Stand” (offline – saved version), list usable | ✅ (on the second attempt, after opening it again with a network connection) |
| Compass icon on the Home Screen | ✅ |

Result: Production 0.2.0 passed (PO, 2026-12-21).

## 17. Known limit

For information, not a check item.

## Findings and follow-up tasks

- 6.7: Fix the wrapping of the content value (column widths of the element table). Fixed (US-003), retest passed (2026-12-12).
- Search with a period only in material numbers (PO decision: option A), change to US-002. Implemented, retest passed (2026-12-12).

- Adapt the manual test list: Items 1.8, 1.9 and 2.6 should describe the offline behavior. It should also say that the Home Screen app has its own storage.
