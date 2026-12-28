# User Manual Material Compass

> English version of [`docs/manual/bedienung.md`](../../manual/bedienung.md). The German file is the source.

The Material Compass shows metal materials (steels, stainless steels, aluminum alloys) with standard, equivalent designations and composition. It runs in the browser of the iPhone. You need an internet connection when you open it for the first time and for updates; after that you can also use it without a network (see section 12).

## 1. Open the app and add it to the Home Screen

1. Open the address of the app in Safari (you get it from your contact person).
2. Wait a moment: “Loading catalog …” appears, then the list.
3. In Safari, tap the Share icon (square with an arrow pointing up).
4. Choose “Add to Home Screen”. The name “Werkstoffe” (materials) is suggested.
5. Tap “Add”.

Result: The “Werkstoffe” icon is on the Home Screen. It opens the app in full screen without the Safari bar. There, too, you need internet when you open it for the first time; after that the app also works without a network.

Typical problems:
- “Add to Home Screen” is missing: You are not in Safari. Open the address in Safari.
- You see an old version: Close the app in the App Switcher and open it again (see section 13).

## 2. Overview

The overview (“Materials”) shows all materials as a list. Each entry shows material number, short name and material group. Order: first steels, then stainless steels, then aluminum alloys; within the group in ascending order by number. For aluminum, the EN AW number is shown as the material number.

Tap an entry to open the details.

## 3. Search

1. Tap the “Search” field.
2. Enter part of the material number, the short name or an equivalent designation (e.g. `304`).

Result: The list immediately shows only matching materials, along with the count, e.g. “3 results”.

Tips:
- The spelling does not matter: upper/lower case, spaces, periods and hyphens are ignored. `14301` finds `1.4301`, `x5crni1810` finds `X5CrNi18-10`.
- Equivalent designations (e.g. AISI 304) are included in the search.
- Clear the search field: Tap “Clear search field”.

## 4. Filter by material group, alloying element and standards system

1. Under “Material group”, choose a group (default: “All”).
2. Under “Alloying element”, choose an element, e.g. “Mo – Molybdenum”. Materials appear whose composition lists the element.

3. Under “Standards system”, choose a standards system, e.g. AISI. Only materials that have an equivalent designation in this system appear. The names of the systems are not translated. If the catalog contains no equivalent designations, this filter does not exist.

Search and all filters apply together (AND): Only materials that meet everything appear. Only groups, elements and standards systems that occur in the catalog are available for selection.

Undo a filter: choose “All” again. The list gets longer.

## 5. Reset

If nothing matches, “No results” appears with “No material matches the search and filters.” Tap “Reset search and filters”. Result: The complete list appears.

## 6. Read details and content values

Tap a material in the overview.

**General information:** Material number, short name, material group, standard and, if available, equivalent designations (e.g. AISI 304). If there are none, this line is omitted.

**Composition:** The table “Alloying elements with content in % by mass” has the columns “Element” (symbol), “Name” and “Content (% by mass)”. The base element (e.g. iron) comes first.

This is how you read the content:

| Display | Meaning | Example |
|---|---|---|
| 17.5 – 19.5 | Range from … to … % by mass | Chromium 17.5 to 19.5% |
| ≤ 0.07 | at most (upper limit) | Carbon at most 0.07% |
| ≥ 0.02 | at least (lower limit) | Aluminum at least 0.02% |
| 0.7 | fixed value | Manganese 0.7% |
| balance | base element, fills up to 100% | Iron |

**Equivalents in other standards:** If the material has equivalent designations, the section “Equivalents in other standards” shows them separately by standards system, e.g. AISI 304. Below it is the note “Approximation without guarantee, not a statement of equivalence.” That means: The information helps you with orientation, but does not say that two materials are interchangeable. Always check that against the standard. If another material in the catalog also has the same designation, “Other materials with the designation …” appears below it, e.g. “Other materials with the designation AISI 1045”, with one link each (material number and short name) that opens its details. If there are no equivalent designations or no other materials, the respective part is omitted.

**Source:** Title, publisher and license of the data, plus “Demo data without guarantee.”

Back to the overview: Tap “Back” or swipe from the left edge to the right. Search, filters and scroll position are kept.

Typical errors:
- “Material not found” (“There is no material in the catalog for this address.”): The address is not correct. Tap “To the overview”.

You can save or pass on the address of a material; it opens its details directly.

## 7. Change the language

At the top of the app is the “Language” switcher with “Deutsch”, “English” and “Français”. Tap the language you want. All texts change immediately, including group and element names and the number format. Material number, short name, standard, source and equivalent designations remain untranslated.

When opened for the first time, the app uses French or English if your iPhone is set to French or English, otherwise German. Your choice is remembered. If the browser cannot save it (e.g. in private mode), it only applies until you close the app.

Note: The French and English texts have not yet been checked by a subject-matter expert (beta).

## 8. Dark mode

The app follows the iPhone: Settings › Display & Brightness › Light or Dark (or switch in Control Center). There is no separate switch in the app. The change takes effect immediately.

## 9. Accessibility and VoiceOver

Turn on VoiceOver: Settings › Accessibility › VoiceOver.

- Each list entry is read out as a whole (number, short name, group) and opened with a double tap.
- After a search or filter, the number of results is announced, even with 0 results.
- Loading and error messages are announced. So are the result of “Check for updates”, the note “Offline – saved version” and the notes about a new catalog version or a new app version.
- The equivalents in other standards have their own heading; “system – designation” is read out as one unit, the links carry material number and short name.
- The composition is a table with column headers.
- The language switcher is called “Language”; the pronunciation follows the chosen language.
- Controls are at least 44 × 44 points in size, also for gloves. The font size follows the iPhone setting Text Size.

Note: VoiceOver on a real iPhone has not been checked by humans so far (see [Manual test](handtest-iphone.md)).

## 10. Note: demo data without guarantee

The catalog (41 materials) is a demonstration catalog. The values were not individually checked against standards or data sheets; equivalent designations are approximations. It replaces neither a standard nor a material test certificate. Do not use the information for decisions where reliability matters. Details: `docs/data/katalog-quellen.md`.

## 11. If the catalog does not load

Instead of the list, “The catalog could not be loaded.” appears with a reason:
- “Please check your connection and try again.” (no connection)
- “The server reports an error. Please try again later.”
- “Loading is taking too long. Please check your connection and try again.”
- “The catalog data is faulty or in an unknown format.” (report this to your contact person)

What to do:
1. Check Wi-Fi, cellular and airplane mode.
2. Tap “Try again”. Result: The message disappears, the list appears.

If “Sign-in required” with “Sign in” appears instead, your sign-in has expired (see section 14).

If “The catalog is empty” (“No materials have been added yet.”) appears, report that too.

If you see “Something went wrong. Please reload the page.”: Reload the page in Safari, or close the app and open it again.

## 12. Use offline

The app works without a network if you have opened it once with a network beforehand.

1. Open the app once with Wi-Fi or cellular and wait until the list appears.
2. From now on you can also open the app in airplane mode or without reception, e.g. on the shop floor.

Result: App and catalog appear as usual. You can search, filter and open details, including material addresses that you have saved. This also applies after a restart of the Home Screen app.

Important:
- You need a network the very first time you open it. Without a network and without a saved version, “The catalog could not be loaded.” appears with “Try again” (see section 11).
- iOS can delete saved website data if you do not use the app for a long time or storage is low. The app then reloads the catalog at the next start with a network. There is no guarantee that the data will remain.
- In Safari's private mode, the app cannot save anything; it then only works with a network.

### Catalog version and offline note

Above the list, a line “Catalog as of <date>” (e.g. “Catalog as of December 9, 2026”) shows from when the displayed data dates. The date follows the chosen app language.

If the app was last unable to fetch a new version because there is no connection, “Offline – saved version” is shown as well. You can then continue to use the app as normal. As soon as the network is back and the app has checked again, the note disappears by itself; you do not have to reload anything. While the catalog is loading, in case of an error or with an empty catalog, there is no “Catalog as of” line.

The app does not show a warning if the version is old. Pay attention to the date for important decisions.

## 13. Updates

The app checks for new things by itself: when opened with a network, when you return to it and when the connection is back. There are two kinds of new things. A note only appears when you see the overview with the catalog loaded.

| Message | Meaning | What you can do |
|---|---|---|
| “New catalog version available” with “Show now” | The app has saved new material data but does not show it yet, so that the list does not change under your finger. | Tap “Show now”: The new version appears immediately, without reloading. Search and filters stay, a filter value that no longer exists is reset. Or ignore it: The next time you open the app, the new version applies. |
| “New version available” with “Reload now” | There is a new version of the app itself. | Tap “Reload now”: The app starts in the new version, your language choice stays. Or ignore it: The app does not reload by itself. Quit it in the App Switcher (swipe up) and open it again, then the new version runs. |

If you are currently viewing a material that the new version no longer contains, “Material not found” appears after “Show now”. Tap “To the overview”.

### Check for updates yourself

1. In the overview, tap “Check for updates”.
2. Wait a moment; “Checking …” appears, and after 10 seconds at the latest the result.

Possible messages:
- “Catalog is up to date”: You have the latest version.
- “New catalog version available”: There is new data. Tap “Show now”.
- “No connection”: The app cannot reach the server. Check Wi-Fi, cellular and airplane mode and try again later. Your saved version remains unchanged.
- “Sign-in required”: Your sign-in has expired. Tap “Sign in” (see section 14). Your saved version remains usable.
- “Update failed”: The server delivered something faulty or incomplete. Your previous version remains unchanged and usable. Tap “Try again”; if that does not help, report it to your contact person.

A new version only replaces the old one when it has been completely loaded and checked without errors; otherwise the old one is kept.

## 14. Sign-in required

The app is protected by a sign-in (email address and a code that you receive by email). The sign-in is valid for about a month. After that you have to sign in again once. The app notices this when checking for new things and tells you.

### If the sign-in has expired

Above the list is “Sign-in required – saved version” with the “Sign in” button. You can continue to use the app: list, search, filters and details show the last saved version. But new material data and new app versions only arrive after you sign in. VoiceOver announces the note without moving the focus.

The same appears when you tap “Check for updates” in the overview: Instead of “No connection”, “Sign-in required” is shown next to the button.

### Sign in again

Prerequisite: You have a network.
1. Tap “Sign in”. Result: The sign-in page appears.
2. Enter your email address and read the code in your mail app. Enter the code on the sign-in page. Result: You return to the app, the overview appears.
3. Wait a moment. The app now checks for new things; the note “Sign-in required” has disappeared. If there is something new, “New catalog version available” or “New version available” appears (section 13).

Tips and typical errors:
- If you switch to the mail app and cannot get back to the sign-in page, open the app again and tap “Sign in” once more. A new code will be sent.
- The back swipe gesture after signing in can lead to the sign-in page. That is normal; swipe forward again or close the app in the App Switcher and open it again.
- If your address is not on the list of invited people, no code arrives and you only see the error page of the access protection. Contact your contact person.
- If the network is gone in the meantime, the app stays open and shows “Offline – saved version”. You then do not get to the sign-in page; try again later.

### When opening for the first time

If you do not have a saved version yet (first start, or iOS has deleted the data) and the sign-in has expired, “Sign-in required” appears instead of the list, with “Please sign in to load the catalog.” and “Sign in” (instead of “Try again”). This also applies if you open a material address directly. Sign in as described above; the app then loads the catalog.

### Without a network

Without a network, the app continues to show “Offline – saved version” and never “Sign-in required”. Signing in only works with a network.
