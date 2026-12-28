# Manual test release 0.3.0 (iPhone): English

> English version of [`docs/releases/handtest-0.3.0.md`](../../releases/handtest-0.3.0.md). The German file is the source.

Supplements the checklist `docs/manual/handtest-iphone.md`. Tester: PO. On production after deployment.

- Version: release 0.3.0 · Date: 2026-12-28 · Device/iOS: iPhone, Safari and home-screen app

Result per item: ✅ OK · ❌ error (note briefly) · ➖ not testable

**Order:** Do item 1 first, while the device is still running 0.2.0. After that, delete website data only where requested.

| # | Check item | Expected | Result |
|---|---|---|---|
| 1 | After deployment, open the existing app with a network, or return to it after more than a minute | “Neue Version verfügbar” (New version available, in the language shown so far); after “Jetzt neu laden” (Reload now), “English” is in the language switcher; a language you chose yourself stays | ✅ |
| 2 | Set the device language to English, delete website data, open the address in Safari and sign in | The app starts in English (“Material Compass”, “Materials”) | ✅ |
| 3 | Switch the language to “Deutsch”, then “Français”, then “English” | All texts, material groups and element names change immediately without reloading; no leftover texts from another language | ✅ |
| 4 | Choose “Deutsch”, close the app and reopen it (device still English), then choose “English” | German stays after the restart; English can be chosen again | ✅ |
| 5 | Detail view in English, e.g. a material containing molybdenum; portrait, narrowest available width or page zoom | Numbers like “0.07”; “Molybdenum” and “Element” not broken inside the word; no horizontal scrolling; number, short name, standard and designations untranslated | ✅ |
| 6 | Overview in English, light and dark | Header on one line (from 390 px width), catalog date like “December 9, 2026”, language switcher easy to tap, everything readable | ✅ |
| 7 | Add the app to the Home Screen or open the Home Screen app and sign in | Full screen, compass icon; English can be chosen and stays after a restart | ✅ |
| 8 | Airplane mode on, open the Home Screen app | List and detail usable, “Offline – saved version”, language switching works | ✅ |

Result and date: all 8 items passed (PO, 2026-12-28). Delivered from the PO's Mac, behind Cloudflare Access.
