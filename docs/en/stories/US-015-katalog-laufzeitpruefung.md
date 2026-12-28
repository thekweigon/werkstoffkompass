---
id: US-015
titel: Check the catalog at runtime (references and uniqueness)
feature: F-05
prioritaet: muss
status: released
nfr: [NFR-10, NFR-13, NFR-14]
---

# US-015: Check the catalog at runtime (references and uniqueness)

> English version of [`docs/stories/US-015-katalog-laufzeitpruefung.md`](../../stories/US-015-katalog-laufzeitpruefung.md). The German file is the source.

**As a** skilled worker, **I want** the app not to display a catalog with contradictory data **so that** I do not rely on incorrectly linked or duplicate materials, even if the catalog later comes from a source other than the delivery (stored version, server).

## Acceptance criteria
- **AK-1:** **Given** a valid catalog (demo catalog and all valid fixtures `*.catalog.json`, also with an empty material list), **when** `parseCatalog` checks it, **then** it is accepted (no false alarm, US-001 AK-9).
- **AK-2:** **Given** a material refers with `group` to a group that is missing in `groups`, **when** the catalog is checked, **then** it is rejected with error type `format` and the error message states the path of the material.
- **AK-3:** **Given** a material refers with `sourceId` to a source that is missing in `sources`, **when** the catalog is checked, **then** it is rejected with error type `format` (path stated).
- **AK-4:** **Given** two materials have the same `id` or the same `number`, **when** the catalog is checked, **then** it is rejected with error type `format` (path and duplicate value stated).
- **AK-5:** **Given** a material lists an element more than once, has `min` greater than `max`, or has more than one base element (`balance`), **when** the catalog is checked, **then** it is rejected with error type `format`.
- **AK-6:** **Given** two groups have the same `id` or the same `order`, **when** the catalog is checked, **then** it is rejected with error type `format`.
- **AK-7:** **Given** a rejected catalog at startup without a stored version, **when** the app opens, **then** the error message with “Erneut versuchen” (Try again) appears within 10 s (US-001 AK-5, NFR-10); a rejected catalog never replaces a stored version (US-006 AK-8, NFR-13).
- **AK-8:** **Given** a catalog with a higher minor version (1.x) and additional fields unknown to this app version, **when** it is checked, **then** it is accepted and the unknown fields are ignored; a catalog with a different major version is rejected (ADR-0002).
- **AK-9:** **Given** all intentionally invalid fixtures `invalid-*.json`, **when** both the check chain (stage 26) and `parseCatalog` check them, **then** both reject each of these files, and every data rule from `docs/data/katalog-liefervertrag.md` (“Datenregeln” (data rules)) has at least one such file (NFR-14).

## Notes / open questions
- PO decision (2026-12-09): The added edge-case AKs (AK-6, AK-8) and NFR-14 are confirmed.
- INVEST: size S; can be delivered independently; **prerequisite for US-006**, because only checked versions are stored.
- The rules are the data rules already in force from stage 26 and the delivery contract; no new business rules are created (AK-6 and AK-8 add edge cases).
- Effect: A catalog that would still be displayed today (e.g. material with an unknown group) is rejected. The delivered demo catalog already passes stage 26; fixtures and tests that intentionally need contradictory data use `invalid-*.json`.
- Rejecting entire catalogs instead of individual materials is deliberate (all or nothing, NFR-13); a partially displayed catalog would be misleading in terms of content.
- Contradiction: none with ADR-0002 (it provides for a runtime check by the parser, “complete schema check in the check chain”); the rule parity (AK-9) complements the ADR statement.
- Working method (lesson from release 1): preview: branch preview with an intentionally invalid catalog (only on the preview, never in `main`) and observation of the error message on the iPhone; no interface change, therefore a short manual test.
