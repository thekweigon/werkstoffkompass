---
id: US-009
titel: Show equivalents in other standards
feature: F-04
prioritaet: soll
status: released
nfr: [NFR-03, NFR-07, NFR-08, NFR-09, NFR-12]
---

# US-009: Show equivalents in other standards

> English version of [`docs/stories/US-009-entsprechungen-anzeigen.md`](../../stories/US-009-entsprechungen-anzeigen.md). The German file is the source.

**As a** skilled worker, **I want to** see in the detail view how a material is designated in other standards systems and which other materials in the catalog have the same designation **so that** I can place a material from another standard and find a suitable material.

## Acceptance criteria
- **AK-1:** **Given** a material with equivalent designations, **when** the detail view appears, **then** a separate section “Entsprechungen in anderen Normen” (Equivalents in other standards) shows the designations separated by standards system: for each entry, the name of the system (e.g. AISI, UNS, AA) and the designation (e.g. 304).
- **AK-2:** **Given** the section from AK-1, **when** it is displayed, **then** it contains the note that these are approximations for orientation without guarantee and not statements of equivalence.
- **AK-3:** **Given** a catalog entry without equivalent designations, **when** the detail view appears, **then** the section, including heading and note, is not displayed (US-003 AK-11).
- **AK-4:** **Given** a designation of the displayed material (same standards system, same designation) also occurs for at least one other material in the catalog, **when** the detail view appears, **then** the section lists these other materials with material number and short name as links; a link opens the detail view of the other material and is at least 44 × 44 CSS pixels in size, and the displayed material itself is not in the list.
- **AK-5:** **Given** no other materials have the same designation, **when** the detail view appears, **then** no empty list and no heading “Weitere Werkstoffe” (Other materials) appears.
- **AK-6:** **Given** the comparison for AK-4, **when** designations are compared, **then** what counts is the same standards system and the same designation according to the normalization rules of the search (upper/lower case, spaces, dots and hyphens are ignored, US-002 AK-2); “304” and “304L” are different.
- **AK-7:** **Given** several equivalents or links, **when** they are displayed, **then** the standards systems are in the order of the catalog entry and the linked materials are in the sort order of the overview (US-001 AK-4).
- **AK-8:** **Given** the detail view, **when** it is operated with VoiceOver, **then** the section can be reached via a heading, the assignment “system – designation” is read out as one unit, and the references are labeled as links with material number and short name.
- **AK-9:** **Given** a selected language, **when** the detail view appears, **then** heading, note and labels are translated, while system names, designations, material numbers and short names remain untranslated (US-004 AK-3); `scripts/check.sh` fails if French texts are missing (US-004 AK-6).
- **AK-10:** **Given** the detail view on an iPhone viewport (320–430 px) at 200% text size, **when** the section is displayed, **then** there is no horizontal scrolling (US-001 AK-10).
- **AK-11:** **Given** the app is offline (F-03), **when** I open the detail view, **then** the section and links appear unchanged (NFR-12).

- **AK-12:** **Given** a catalog in which a material has a standards system outside the list in the delivery contract (AISI, UNS, AA) or has the same combination of system and designation more than once, **when** the check chain (stage 26) runs, **then** it fails and states the material and system; the demo catalog continues to pass.

## Notes / open questions
- PO decision (2026-12-09): The added edge-case AKs (AK-5, AK-6, AK-12) are confirmed.
- INVEST: size M; builds on US-003, independent of F-03; AK-4 to AK-7 (links) can be split off as a separate story if necessary.
- Contradiction/adjustment: Today's display as a comma-separated list “AISI 304, UNS …” in the metadata (US-003 AK-1) is replaced by the section; US-003 AK-1 remains valid with regard to stating the equivalent designations; the associated tests must be adjusted. The label “Vergleichsbezeichnungen” (equivalent designations) in the text catalog can be dropped or renamed (see wording).
- PO decision (2026-12-09): Scope of “standards comparison” in release 2: equivalents per standards system (AK-1 to AK-3), links to materials with the same designation (AK-4 to AK-7) and the filter “Normsystem” (standards system) (US-010). The side-by-side comparison (US-011) is deferred.
- PO decision (2026-12-09): Wording: heading “Entsprechungen in anderen Normen” with the note “Näherung ohne Gewähr, keine Gleichwertigkeitsaussage” (approximation without guarantee, not a statement of equivalence) (cf. `docs/data/katalog-quellen.md`). Materials with the same designation are **not** a statement that they are interchangeable; they are only listed as “other materials with the same designation”.
- PO decision (2026-12-09): Schema v1.0.0 stays; the delivery contract contains the list of systems (AISI, UNS, AA). The data rule (AK-12) is implemented with this story in stage 26.
- Data situation: In the demo catalog, only AISI 1045 has two materials, and UNS occurs only once (see F-04). Without a data extension, the function is visible only to a limited extent; tests derive their expectations from fixtures (test rules), not from today's demo catalog.
- No schema change (schema v1.0.0), see F-04, section on the catalog format.
- Working method (lesson from release 1): preview and manual test on the iPhone for each story: detail view of AISI 1045 (two links), of a material without a designation, light/dark, German/French, VoiceOver, 200% text size.
