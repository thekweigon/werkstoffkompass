---
id: US-012
titel: Review list for the French texts
feature: F-02
prioritaet: muss
status: released
nfr: [NFR-09]
---

# US-012: Review list for the French texts

> English version of [`docs/stories/US-012-pruefliste-franzoesisch.md`](../../stories/US-012-pruefliste-franzoesisch.md). The German file is the source.

**As a** product owner, **I want** a complete, ordered review list of all French texts with their German source text **so that** a native speaker or subject-matter reviewer can review them and I can prove what was reviewed.

## Acceptance criteria
- **AK-1:** **Given** the text catalogs in German and French, **when** the script for generating the review list runs, **then** a Markdown file is created under `docs/review/` with one row per French key: namespace, key, German source text, French text, column “Ergebnis” (result) (empty; choice of “in Ordnung” (OK) or “Änderung” (change)) and column “Anmerkung” (comment) (empty).
- **AK-2:** **Given** the review list, **when** I count its rows, **then** the number matches exactly the number of keys in all French namespaces, including catalog texts (material groups, element names); no key is missing or occurs twice (expectation derived from the text catalogs, not hard-coded).
- **AK-3:** **Given** the same text catalogs, **when** the script runs twice, **then** the output is byte-identical (fixed order: namespace, then order of the keys in the file; no timestamp in the content except for the version passed in).
- **AK-4:** **Given** texts with placeholders (`{name}`) or plural forms (`_one`, `_other`), **when** they are included in the review list, **then** placeholders are unchanged and each plural form is in its own row.
- **AK-5:** **Given** the review list, **when** I read its header, **then** it states the version (hash over all French texts and German source texts), the number of rows, notes on the review (technical terms in metalworking, spelling, consistency, length on small screens) and the note that a human carries out the review.
- **AK-6:** **Given** a review list with the same name that has already been filled in exists, **when** the script runs again, **then** it does not overwrite it, but writes under a name with the new version or aborts with a message.
- **AK-7:** **Given** keys are missing in a language or texts are empty, **when** the script runs, **then** it aborts with an error code other than 0 and names the namespace and key; no incomplete list is created.
- **AK-8:** **Given** an approval record from US-013 with a version exists and French texts have been added or changed since then, **when** the script runs in the mode “since last approval”, **then** the list contains only these keys; without changes, a list without rows is created with a corresponding note.

## Notes / open questions
- INVEST: size S; can be delivered independently (the review itself is done by a human and is not part of the story); AK-8 requires the format of the record from US-013 (coordinate jointly).
- Timing: The review list is generated only once the texts of release 2 are final (text version frozen), otherwise the review is quickly outdated; the script can be ready to run before that. That is why this story is planned as the last one in the order.
- PO decision (2026-12-09): The review list is generated after the release 2 texts are frozen. Release 2 may be published with beta status; the beta label is dropped in a follow-up delivery (US-013).
- PO decision (2026-12-09): The added edge-case AKs (AK-6, AK-7) are confirmed.
- **Open (PO), to be clarified toward the end of release 2; does not block implementation of the script:** Who reviews (requirement for the reviewer, e.g. native speaker with subject-matter knowledge) and whether the review list is additionally needed as a spreadsheet file for reviewers without GitHub.
- No names of reviewers are specified in the list; only the role is named in the record (US-013).
- The script belongs in `scripts/`; the architect defines its name and location in the plan. It uses the existing library of the translation check (`scripts/check.d/lib/i18n-check.mjs`) and is covered by the self-test of the check chain.
- Working method (lesson from release 1): preview: review list readable on the PO's phone screen (Markdown table); no manual test of the app on the iPhone necessary (no interface change).
