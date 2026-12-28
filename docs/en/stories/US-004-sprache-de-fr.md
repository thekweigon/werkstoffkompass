---
id: US-004
titel: Language German and French
feature: F-02
prioritaet: muss
status: released
nfr: [NFR-03, NFR-09, NFR-11]
release: "0.1.0 (2026-12-09); AK-11 with 0.2.0"
---

# US-004: Language German and French

> English version of [`docs/stories/US-004-sprache-de-fr.md`](../../stories/US-004-sprache-de-fr.md). The German file is the source.

**As a** skilled worker, **I want to** use the app in German or French **so that** I can understand it in my language.

## Acceptance criteria
- **AK-1:** **Given** no language has been chosen in the app yet and the device language (`navigator.language`) has the prefix `fr` (e.g. `fr`, `fr-CH`, `fr-BE`), **when** I open the app for the first time, **then** it appears in French; with any other device language, in German (since US-022: in English for the prefix `en`).
- **AK-2:** **Given** the app is open, **when** I change the language in the app, **then** all visible texts switch to the selected language without reloading the page.
- **AK-3:** **Given** a language is selected, **when** the overview or detail view is displayed, **then** interface texts (including the demo data note), material groups and element names are in this language; material number, short name, standard, data source and equivalent designations remain untranslated.
- **AK-4:** **Given** a language is selected, **when** numbers are displayed (e.g. content, number of results), **then** they are formatted according to the format rules of the selected app language (not the device language), e.g. decimal comma “0,07”.
- **AK-5:** **Given** a language is selected, **when** the app is displayed or the language is changed, **then** the `html` element has the attribute `lang` with the value `de` or `fr`, so that VoiceOver reads aloud with the correct pronunciation.
- **AK-6:** **Given** a text is missing in the French translation (interface or catalog: material groups, element names), **when** `scripts/check.sh` runs, **then** the check fails and states the missing key.
- **AK-7:** **Given** I have changed the language in the app, **when** I close the app and open it again, **then** it appears in the selected language, regardless of the device language.
- **AK-8:** **Given** the language choice cannot be saved (storage blocked or full), **when** I change the language, **then** the app still switches the language for the current session and shows no error message.
- **AK-9:** **Given** the saved language choice has an unknown value (e.g. after a language is later removed), **when** I open the app, **then** the rule from AK-1 applies.
- **AK-10:** **Given** any view of the app, **then** the language switcher is reachable, has a label that can be used with VoiceOver, and is at least 44 × 44 CSS pixels in size (WCAG 2.2 AA).
- **AK-11:** **Given** a language is entered in the language registry for which the JavaScript runtime (`Intl.NumberFormat`/`Intl.DateTimeFormat`) knows no format rules, **when** `scripts/check.sh` runs, **then** the check fails and names the language concerned; this way, a new language cannot format according to the device language unnoticed (safeguard for AK-4 and NFR-11; PO decision, 2026-12-11, variant A: check when adding, no fallback in the app).

## Notes / open questions
- Dependency: The translation scaffold (AK-1, 2, 5, 6) should be in place before or with US-001 so that no texts have to be moved out later; AK-3 (catalog texts) needs the catalog (US-001) and details (US-003). Otherwise, the story stands on its own.
- The structure must accommodate further languages without a code change (F-02); checked only for FR and DE in release 1.
- PO decision (2026-12-09): Every language code with the prefix `fr` counts as French. No visible beta note for the French texts (internally, they are considered beta until a human has reviewed them for subject-matter accuracy). Source, standard and equivalent designations remain untranslated; the demo data note is translated. All added AKs are confirmed.
