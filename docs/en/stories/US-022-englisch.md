---
id: US-022
titel: English as a third language
feature: F-02
prioritaet: soll
status: released
nfr: [NFR-03, NFR-09, NFR-11]
release: "0.3.0 (2026-12-28)"
---

# US-022: English as a third language

> English version of [`docs/stories/US-022-englisch.md`](../../stories/US-022-englisch.md). The German file is the source.

**As** a reader of the English edition of the book or an English-speaking skilled worker, **I want to** use the app in English **so that** I understand it without knowing German or French.

## Acceptance criteria
- **AK-1:** **Given** no language has been chosen in the app yet and the device language has the prefix `en` (e.g., `en`, `en-US`, `en-GB`), **when** I open the app for the first time, **then** it appears in English; for all other device languages, US-004/AK-1 applies unchanged.
- **AK-2:** **Given** the app is open, **when** I choose “English”, **then** all texts change without a reload, and the choice still applies the next time I open the app.
- **AK-3:** **Given** English is chosen, **when** the detail view is shown, **then** user interface texts, material groups and element names are in English; material number, short name, standard, data source and equivalent designations stay untranslated.
- **AK-4:** **Given** English is chosen, **when** numbers and dates are shown, **then** they follow the English format rules, e.g., “0.07” and “December 9, 2026”.
- **AK-5:** **Given** English is chosen, **when** the overview or the detail view is shown in light or dark mode, **then** there is no violation of WCAG 2.2 AA; even with three languages in the switcher, the page does not scroll horizontally at 320 px.
- **AK-6:** **Given** a text is missing in the English translation, **when** `scripts/check.sh` runs, **then** the check fails and names the missing key.

## Notes / open questions
- PO assignment (2026-12-26): The repo remains the companion repo of both editions of the book; an English version and English documents are added, the German original stays in place. The documents are in `docs/en/` with the same file names.
- For English devices, this story replaces the rule “any other device language in German” from US-004/AK-1.
- Spelling: American English, terms as in the English edition of the book.
- Not an architecture topic: ADR-0003 provides for further languages through files alone (NFR-11). Code changes affect layout only: a whole-pixel line height of the title in the header; narrower language switcher buttons below 430 px so the header stays on one line at 390 px; more room in the composition table below 375 px (detail view margin, column padding, hyphenation of the element name).
- Follow-up (2026-12-28, check run on Linux with WebKit): English element names such as “Molybdenum” and the column header “Element” broke inside the word at 320 px (US-003/AK-2, AK-10); fixed, the column header now has its own test. The test for US-003/AK-4 failed in WebKit because the first entry slipped below the visible area with a two-line header and the test scrolled before tapping; the app restored the position correctly. The test no longer depends on the header height.
- Internally, English has the status `beta` until a human has checked the texts for technical accuracy (like French).
- Confirmed by the PO (2026-12-28): acceptance criteria, app texts and manual test on the iPhone. Open: release by the PO.
