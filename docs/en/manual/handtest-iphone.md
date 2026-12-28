# Manual test on the iPhone (checklist for the product owner)

> English version of [`docs/manual/handtest-iphone.md`](../../manual/handtest-iphone.md). The German file is the source.

Duration: about 10 minutes for sections 1 to 8, plus about 30 minutes for sections 9 to 17 (release 2, mandatory for US-005 to US-008) and about 20 minutes for section 18 (sign-in required, US-020; only after the freeze until 2026-12-21, 13:00). Purpose: check on a real iPhone with Safari (ADR-0006). The automatic tests run locally only with Chromium; WebKit/VoiceOver are not proven by them (NFR-08).

**Preparation**
- iPhone with a current iOS version (additionally, if available: a device with the previous major version).
- Address of the test installation (preview/release candidate): `__________________`
- Version/commit: `__________________` · Date: `__________` · Device/iOS: `__________________`
- At the start, in Safari: delete the website data of the address (Settings › Safari › Advanced › Website Data) so that everything is loaded fresh.

Result per item: ✅ OK · ❌ error (note briefly, with a screenshot if possible) · ➖ not implemented/not testable.

Note: Items for US-002, US-003, US-004 and (sections 8 to 18) release 2 are included even if the story is not yet implemented at the time of the test. In that case enter ➖.

## 1. Start in the browser and catalog (US-001)
| # | Check item | Expected | Result |
|---|---|---|---|
| 1.1 | Open the address in Safari (Wi-Fi) | Briefly “Loading catalog …”, then the list; no empty page | |
| 1.2 | Look at the list | Entry shows material number, short name, material group; nothing else | |
| 1.3 | Order | First steels, then stainless steels, then aluminum; within the group in ascending order by number (e.g. 1.0038 before 1.0402) | |
| 1.4 | Scroll through the whole list | All entries reachable (41 in the demo catalog), each only once; no sideways swiping/shifting of the page | |
| 1.5 | Portrait and landscape | No horizontal scrolling, no cut-off text, notch/home indicator cover nothing | |
| 1.6 | Tap entries with your thumb (also with a glove, if available) | Accurate, no mistyping on the neighboring entry | |
| 1.7 | Tap an entry | Detail view of this material opens (US-003) | |
| 1.8 | Delete website data, airplane mode on, reload the page | Understandable error message and a button “Try again”, no empty list | |
| 1.9 | Airplane mode off, tap “Try again” | Error message disappears, list appears | |
| 1.10 | Cellular instead of Wi-Fi, load the page fresh | List visible in about 3 seconds | |

## 2. Home Screen app
| # | Check item | Expected | Result |
|---|---|---|---|
| 2.1 | Share › “Add to Home Screen” | Name “Werkstoffe” (materials) suggested, app icon is recognizable (no gray default icon) | |
| 2.2 | Start the app from the Home Screen | Opens without the Safari bar (full screen), status bar readable, list appears | |
| 2.3 | Quit the app (App Switcher) and restart it | Starts correctly again, list appears | |
| 2.4 | Tap a material (US-003) | Detail view with a visible back button of the app (at least thumb-sized) | |
| 2.5 | Back button and back swipe gesture from the left edge | Back to the overview; search, filter and scroll position are kept (US-003 AK-4) | |
| 2.6 | Airplane mode on, restart the app **without** a previous visit (after deleting the website data) | Error message with “Try again”; with a previous visit see section 9 (offline) | |

## 3. VoiceOver (Settings › Accessibility › VoiceOver)
| # | Check item | Expected | Result |
|---|---|---|---|
| 3.1 | Loading with VoiceOver turned on (reload the page) | “Loading catalog” is announced | |
| 3.2 | Go through the list by swiping right | Each entry is **one** element and is read out as a whole: number, short name, group; recognizable as a link/button | |
| 3.3 | Open an entry with a double tap | Detail view opens; VoiceOver focus is sensibly at the beginning of the view | |
| 3.4 | Error case (airplane mode) | Error message is announced automatically; “Try again” is reachable | |
| 3.5 | After “Try again” (finding from test: focus goes nowhere) | Note where the VoiceOver focus is after success (expected: in the list/at the top of the page, not “lost”) | |
| 3.6 | Rotor › Headings / Links | Heading “Materials” and all entries can be found as links | |
| 3.7 | Search and filters (US-002) | Search field and filters are labeled; after input the number of results is announced, even with 0 results | |
| 3.8 | Detail table (US-003) | Element table is read out as a table with column headers (symbol, name, content) | |
| 3.9 | Language switcher (US-004) | Has an understandable label and can be operated | |
| 3.10 | Pronunciation after changing the language (US-004) | French texts are read with a French voice, German ones with a German voice | |

## 4. Dark mode (Settings › Display & Brightness › Dark)
| # | Check item | Expected | Result |
|---|---|---|---|
| 4.1 | Open the app in the browser and as a Home Screen app | Dark background, light text, no white areas or flashing at the start | |
| 4.2 | List, group label, error message (airplane mode) | Everything easy to read, error message and button clearly recognizable | |
| 4.3 | Detail view and table (US-003), search/filters (US-002) | Readable, borders and selection states recognizable | |
| 4.4 | Switch to light while the app is open (Control Center) | App follows immediately, without reloading | |
| 4.5 | In light mode in sunlight/at high brightness | Text remains readable | |

## 5. French (US-004)
| # | Check item | Expected | Result |
|---|---|---|---|
| 5.1 | Set the device language to French (Switzerland), delete website data, open the app again | App appears in French (first opening) | |
| 5.2 | Language switcher to German | All texts change immediately, without reloading; including groups, element names, notes | |
| 5.3 | Back to French, close the app, open it again | Stays French, regardless of the device language | |
| 5.4 | Numbers in the detail view and number of results | French format (decimal comma, non-breaking spaces where customary) | |
| 5.5 | No leftover German text | Nowhere (including error message, “The catalog is empty”, “Material not found”, demo data note) | |
| 5.6 | Texts longer than German | Nothing cut off, no sideways scrolling at 320–430 px | |
| 5.7 | Private browsing (storage blocked) | Language change works for the session, no error message | |
| 5.8 | Language switcher in every view | Reachable, labeled, thumb-sized | |

## 6. Search and details (US-002, US-003)
| # | Check item | Expected | Result |
|---|---|---|---|
| 6.1 | Search `14301` and `1.4301` | Same results; `x5crni1810` finds X5CrNi18-10 | |
| 6.2 | Search field with keyboard | Keyboard does not permanently cover the list/results; page does not zoom by itself when tapped | |
| 6.3 | Filter material group, then alloying element | List adapts immediately; only values that occur can be selected; both together = AND | |
| 6.4 | Search without results (e.g. `zzzz`) | “No results” with a button to reset; then the full list | |
| 6.5 | Clear search / remove filters individually | List gets longer again | |
| 6.6 | Open the detail view | Number, short name, group, standard, equivalent designations (if available), element table in catalog order | |
| 6.7 | Content “max.”, “min.–max.” and “balance” (Fe, Al) | Displayed understandably and correctly | |
| 6.8 | Source and note “Demo data without guarantee” | Visible | |
| 6.9 | Reload the detail view in Safari / open the address directly | The same material appears | |
| 6.10 | Unknown material address (change the end of the address) | “Material not found” with a button to the overview | |

## 7. General impression
| # | Check item | Result |
|---|---|---|
| 7.1 | Text with the largest dynamic font size (Settings › Display › Text Size) remains usable | |
| 7.2 | Response feels quick (scrolling, tapping, searching) | |
| 7.3 | Anything incomprehensible, missing or annoying? (free text) | |

## 8. Release 2, step 1 (US-014, US-017)
| # | Check item | Expected | Result |
|---|---|---|---|
| 8.1 | Safari: open a material, then look at the tab overview (Tabs icon) | Tab has the title “<number> <short name> – Material Compass”, e.g. “1.4301 X5CrNi18-10 – Material Compass” | |
| 8.2 | Safari: History (Bookmarks icon › History) after visiting the overview and two materials | Entries can be told apart: “Material overview – Material Compass” and, per material, number and short name | |
| 8.3 | Open an unknown material address (change the end of the address) | Title “Material not found – Material Compass” | |
| 8.4 | Switch the language to French, look at the tab overview | Title in French (“Liste des matériaux – Werkstoffkompass”, “Matériau introuvable – Werkstoffkompass”); number and short name unchanged | |
| 8.5 | VoiceOver on, go from the overview to a material | When the page changes, the new title or the heading is announced; note what exactly is spoken | |
| 8.6 | Home Screen app: look at the App Switcher | Shows the app name; the page title is hardly visible there (visual check only, no finding expected) | |
| 8.7 | Delete the old Home Screen icon, add the app again (Share › “Add to Home Screen”) | Icon is the familiar Material Compass icon, unchanged and not gray | |
| 8.8 | Header on a narrow screen (iPhone SE or smallest width, portrait) and largest text size / Safari page zoom 200% | Header wraps, nothing cut off, no sideways scrolling (also in French) | |

For US-015 (catalog check when loading) and US-016 (fallback for missing catalog texts), there is normally no change to the user interface and therefore no separate manual test. The throwaway preview branches provided for in the plan are dropped because only the working branch can be pushed from the cloud; both stories are covered by E2E tests in Chromium and WebKit. If a name is missing during the manual test in French, a German text or an abbreviation (symbol) is permitted, never a text like “group.steel”.

## 9. Release 2: Offline (US-005, US-006)
Prerequisite for 9 to 16: Safari **and** Home Screen app, each first opened with a network. The Home Screen app has its own storage; do the first visit there separately.

| # | Check item | Expected | Result |
|---|---|---|---|
| 9.1 | Delete website data, open the address in Safari with a network (first visit), wait for the list, open a material (US-005 AK-5, US-006 AK-5) | List in about 3 seconds, details open; no error message | |
| 9.2 | Airplane mode on, close the Safari tab, open the address again (US-005 AK-1, US-006 AK-1) | Header, language switcher **and** the complete list appear, no browser error page, no “The catalog could not be loaded.” | |
| 9.3 | In airplane mode, open several detail pages and return via “Back” (US-006 AK-2) | All details open; search, filters and scroll position are kept | |
| 9.4 | In airplane mode, open a detail address directly (address with `#/material/…` from history or bookmarks) (US-005 AK-2) | The same material appears | |
| 9.5 | Home Screen app: open with a network, quit (App Switcher), airplane mode on, open the app again (US-005 AK-1, US-006 AK-1) | App and catalog appear as in 9.2 | |
| 9.6 | In airplane mode, change the language, quit the app and open it again (US-005 AK-1) | Language choice stays, list appears | |
| 9.7 | Private browsing (storage blocked), open with a network (US-005 AK-3, US-006 AK-10) | App works as in release 1, no error message | |
| 9.8 | Delete website data, airplane mode on, open the app (no saved version, cf. 2.6) (US-006 AK-5) | Error message with “Try again”; after the network is back and “Try again”, the list appears | |

## 10. Release 2: New catalog version in the background (US-008 AK-1 to AK-4)
Preparation: Open the test installation with an **older** catalog version. Then have the installation redeployed with a changed catalog (different date, at least one material more or fewer).

| # | Check item | Expected | Result |
|---|---|---|---|
| 10.1 | Leave the old version open, enter a search term, set filters, scroll the list a bit; leave the app briefly and return after more than a minute (US-008 AK-2) | Note “New catalog version available” with “Show now” appears; list, search, filters and scroll position do **not** change, the list does not jump | |
| 10.2 | Tap “Show now” (US-008 AK-3) | New version appears without reloading, note disappears, search stays; “Catalog as of” shows the new date | |
| 10.3 | Set a filter value that the new catalog no longer contains, then “Show now” (US-008 AK-3) | This filter is reset, the list is not empty without explanation | |
| 10.4 | Detail view open of a material that is missing in the new version, then “Show now” (US-008 AK-4) | “Material not found” with the button “To the overview” | |
| 10.5 | Do **not** adopt the new version, quit the app and open it again (US-008 AK-1) | New version is shown immediately, without a note | |
| 10.6 | Note during loading, error or empty catalog (US-008 AK-11) | Does not appear there | |

## 11. Release 2: New app version (US-008 AK-7 to AK-9)
Preparation: Open the old version, then have a new app version deployed (every deployment creates one).

| # | Check item | Expected | Result |
|---|---|---|---|
| 11.1 | Leave the old version open, leave the app and return after more than a minute (US-008 AK-7) | Note “New version available” with “Reload now”; the app does not reload by itself | |
| 11.2 | Set the language to French, tap “Reload now” (US-008 AK-8) | New version starts, language stays, note is gone | |
| 11.3 | Set up the old version again (delete website data, open the old address), have a new version deployed, let the note appear but **ignore** it; swipe the app away in the App Switcher and open it again (US-008 AK-9) | New version is active, **without** “Reload now” having been tapped, and without a note | |
| 11.4 | First visit after deleting the website data (US-008 AK-7) | **No** note “New version available” the very first time it is opened | |
| 11.5 | After the update: airplane mode on, open the app (US-005 AK-4) | Catalog still appears; an app update does not delete the catalog | |

## 12. Release 2: “Check for updates” (US-008 AK-5, AK-6)
| # | Check item | Expected | Result |
|---|---|---|---|
| 12.1 | Overview with a network, tap “Check for updates” | Briefly “Checking …”, then “Catalog is up to date”; button thumb-sized | |
| 12.2 | Airplane mode on, tap “Check for updates” | “No connection” within 10 seconds | |
| 12.3 | With a new catalog version on the server, tap “Check for updates” | “New catalog version available” with “Show now” | |
| 12.4 | Only if a faulty test catalog is deployed | “Update failed” with “Try again”; the list remains unchanged | |

## 13. Release 2: Status line “Catalog as of” (US-007)
| # | Check item | Expected | Result |
|---|---|---|---|
| 13.1 | Look at the overview with a network (US-007 AK-1) | Line “Catalog as of <date>”, e.g. “Catalog as of December 9, 2026”; no “undefined” | |
| 13.2 | Switch the language (US-007 AK-2) | Label and date format change immediately without reloading | |
| 13.3 | With a network (US-007 AK-5) | No offline note | |
| 13.4 | Airplane mode on, leave the app and return after more than a minute (or tap “Check for updates”) (US-007 AK-3) | “Offline – saved version” appears; the app can still be used | |
| 13.5 | Airplane mode off, leave the app and return (US-007 AK-4) | Note disappears without reloading | |
| 13.6 | Catalog loading, error case, empty catalog (US-007 AK-6) | No status line | |

## 14. Release 2: Standards system filter and equivalents (US-010, US-009)
| # | Check item | Expected | Result |
|---|---|---|---|
| 14.1 | Look at the “Standards system” filter in the overview (US-010 AK-2, AK-9) | Labeled, thumb-sized; systems in alphabetical order, names untranslated, also in French | |
| 14.2 | Choose a system, e.g. AISI (US-010 AK-1, AK-7) | Only materials with a designation in this system; number of results is shown | |
| 14.3 | Combine search, material group, element and standards system (US-010 AK-3) | Only materials that meet all conditions | |
| 14.4 | Choose a standards system, open a material, go back; then open the address again, also from the Home Screen app (US-010 AK-4) | Filters, search and scroll position are kept | |
| 14.5 | Filter too narrow (US-010 AK-6) | “No results”; “Reset search and filters” also resets the standards system | |
| 14.6 | Detail page of a material with equivalent designations, e.g. AISI 1045 (US-009 AK-1, AK-2) | Section “Equivalents in other standards” with system and designation separate and the note “Approximation without guarantee, not a statement of equivalence.” | |
| 14.7 | AISI 1045: “Other materials with the designation AISI 1045” (US-009 AK-4, AK-7) | The other material as a link with number and short name, thumb-sized; the displayed material is not in the list; link opens its details | |
| 14.8 | Material without equivalent designations (US-009 AK-3) | No section, no heading, no note | |
| 14.9 | Material without other materials with the same designation (US-009 AK-5) | No empty list, no heading “Other materials …” | |
| 14.10 | Switch to French (US-009 AK-9) | Heading, note and labels translated; system names, designations, numbers and short names unchanged | |
| 14.11 | Airplane mode on, open the detail page (US-009 AK-11) | Section and links unchanged | |

## 15. Release 2: VoiceOver (US-007, US-008, US-009, US-010)
| # | Check item | Expected | Result |
|---|---|---|---|
| 15.1 | Airplane mode on and off, note “Offline – saved version” (US-007 AK-7) | Change is announced politely **once** per trigger, the focus does not move; note any double announcement | |
| 15.2 | “Check for updates” (US-008 AK-5) | Result (“Catalog is up to date”, “No connection”, “New catalog version available”) is announced **once** | |
| 15.3 | Notes “New catalog version available” and “New version available” appear (US-008 AK-10) | Each note is announced once; buttons are reachable and can be operated | |
| 15.4 | “Show now” with a double tap (US-008 AK-3) | VoiceOver focus is then on the heading “Materials”, not “lost”; note the position | |
| 15.5 | Detail page, Rotor › Headings (US-009 AK-8) | Heading “Equivalents in other standards” can be found | |
| 15.6 | Lists in the equivalents (US-009 AK-8) | Are announced as a list with the number of entries. Known quirk: Safari may not read `ul` with `list-style: none` as a list; note if the number is missing | |
| 15.7 | `dt`/`dd` pairs “system – designation” (US-009 AK-8) | Are read out as one unit, not as two loose texts | |
| 15.8 | Links under “Other materials …” (US-009 AK-8) | Each link labeled with number and short name; the same link is not read out twice (note duplicate links) | |
| 15.9 | “Standards system” filter (US-010 AK-7, AK-9) | Labeled; number of results is announced after the selection, even with 0 | |

## 16. Release 2: Display (US-007, US-008, US-009, US-010)
| # | Check item | Expected | Result |
|---|---|---|---|
| 16.1 | Smallest width (iPhone SE or 320 px) and largest text size or page zoom 200%: overview with status line, notes, “Check for updates”, standards system filter (US-007 AK-8, US-008 AK-10, US-010 AK-9) | Nothing cut off, no sideways scrolling, controls thumb-sized, notes cover nothing | |
| 16.2 | The same on the detail page with “Equivalents” (US-009 AK-10) | No sideways scrolling, long designations wrap | |
| 16.3 | Light and dark: status line, notes, messages, equivalents (US-007 AK-7, US-008 AK-10) | Easy to read, buttons clearly recognizable | |
| 16.4 | In French: status line, notes, messages, equivalents (US-007 AK-9, US-008 AK-10) | No leftover German texts (except catalog data) | |

## 17. Known limit (for information, not a check item)
iOS can delete saved website data after a longer period of non-use or when storage is low. The app then reloads the catalog at the next start with a network; without a network, the error message with “Try again” appears (US-006 AK-5). There is no guarantee against deletion.

## 18. Release 2: Sign-in required (US-020, ADR-0012 H8)
Not before Monday, 2026-12-21, 13:00: Revoking a session is a change at Cloudflare. Before that, observe H4 to H7 from ADR-0012 (Home Screen app, switching to mail).

**Preparation**
- Target device: Home Screen app **and** Safari, both previously signed in and opened at least once with a network (catalog saved).
- The preview must contain the new version (with US-020). **Devices with the previous preview version** (older service worker) do not get out by themselves with an expired session: They still only see “Offline” and the way to the sign-in is missing. Therefore, **before revoking**, open the preview once with a valid session until “New version available” appears and has been adopted with “Reload now” (then quit the app and open it again). If it is already too late, delete the Home Screen app and add it again (new sign-in required). Production (0.1.0, without service worker) is not affected.
- End the session: Zero Trust › Users › Revoke sessions (label to be checked) for your address.

| # | Check item | Expected | Result |
|---|---|---|---|
| 18.1 | Open the Home Screen app with a network (US-020 AK-1) | List appears from the saved version; after a few seconds at most (10 at the latest), above the list “Sign-in required – saved version” with “Sign in”, **not** “Offline” | |
| 18.2 | Search, filter and open a material (US-020 AK-3) | Everything usable, version unchanged | |
| 18.3 | Tap “Check for updates” (US-020 AK-1) | “Sign-in required” next to the button, no “No connection”, no “Try again” | |
| 18.4 | VoiceOver on, repeat step 18.1 (US-020 AK-1, AK-8) | VoiceOver announces “Sign-in required – saved version” politely (does not interrupt), focus stays, “Sign in” is reachable as a link and named | |
| 18.5 | Tap “Sign in”, sign in with the email code (US-020 AK-5; switching to mail as in H5) | Sign-in page appears (not the app); after the code, return to the app on the overview | |
| 18.6 | **Redirect back with or without `?login`?** After 18.5, check the address (readable in Safari instead of the Home Screen app) and note it | With `?login`: app starts, the marker is removed. Without `?login`: app starts on the overview anyway. Both are OK; please note as an observation: `__________` | |
| 18.7 | After 18.5: wait a moment (US-020 AK-6) | Note “Sign-in required” is gone; if there is something new, “New catalog version available” or “New version available” appears (the message about the new version can also appear although the new code is already running; this is not critical) | |
| 18.8 | Does the app stay in full-screen mode after signing in (without the browser bar)? | Yes; otherwise note it | |
| 18.9 | **Back gesture** (swipe from the left) directly after signing in | Can lead to the sign-in page; known, not an error. From there go forward again or open the app again; after that the app is signed in | |
| 18.10 | Revoke the session again, open the Home Screen app with a network, wait for the note, then airplane mode on and tap “Sign in” (US-020 AK-9) | App stays open, “Offline – saved version”, no browser error page | |
| 18.11 | Session valid, airplane mode on, open the app (US-020 AK-7) | “Offline – saved version”, never “Sign-in required” | |
| 18.12 | Delete website data, revoke the session, open the app with a network (US-020 AK-4) | Instead of the list: “Sign-in required”, “Please sign in to load the catalog.”, “Sign in” within 10 seconds; after signing in, the list loads | |
| 18.13 | The same in French (US-020 AK-8) | “Connexion requise”, “Se connecter”, no leftover German texts; easy to read in light and dark | |
| 18.14 | Revoke the session, open the Home Screen app with a network, wait for the note, tap “Sign in”, on the sign-in page go **back without signing in** (back gesture or “Done”) (US-020 AK-3, finding F-2) | List with the saved version and “Sign-in required – saved version”; **not** just the message “Please sign in to load the catalog.” without a list. In the automatic test this only occurred in the test environment (WebKit on Linux); here we check whether the iPhone is affected | |

## Evaluation
- All items ✅ or ➖ (only for stories not yet implemented): manual test passed, Approval 2 (release) can take place.
- Every ❌: report to the supervisor as an error (item number, device/iOS, screenshot). If it concerns a story, the story goes back to development.
- Enter the result and date here and link them to the release PR: `__________________`
