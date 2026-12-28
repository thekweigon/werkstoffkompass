---
id: US-001
titel: Material overview
feature: F-01
prioritaet: muss
status: released
nfr: [NFR-03, NFR-05, NFR-07, NFR-08, NFR-10]
release: "0.1.0 (2026-12-09)"
---

# US-001: Material overview

> English version of [`docs/stories/US-001-werkstoffuebersicht.md`](../../stories/US-001-werkstoffuebersicht.md). The German file is the source.

**As a** skilled worker, **I want to** see all materials in the catalog in an overview **so that** I can quickly get my bearings and select a material.

## Acceptance criteria
- **AK-1:** **Given** the demo catalog is in place, **when** I open the app, **then** the list shows exactly as many entries as there are materials in the catalog, and each material in the catalog appears exactly once.
- **AK-2:** **Given** the overview is displayed, **when** I look at an entry, **then** it shows the material number, short name and material group (and no other mandatory information).
- **AK-3:** **Given** the overview is displayed, **when** I tap an entry, **then** the detail view of this material opens (US-003).
- **AK-4:** **Given** the overview is displayed, **when** I look at the list, **then** it is sorted by material group and, within the group, by material number in ascending order.
- **AK-5:** **Given** the catalog cannot be loaded (e.g. no connection or server error), **when** I open the app, **then** I see an understandable error message instead of an empty list, and a button “Erneut versuchen” (Try again).
- **AK-6:** **Given** the overview, **when** it is operated with a screen reader (VoiceOver), **then** each entry can be read out as a whole (material number, short name, material group) and selected as a single operable element (WCAG 2.2 AA).
- **AK-7:** **Given** the error message from AK-5 is displayed, **when** I choose “Erneut versuchen” and the catalog can now be loaded, **then** the error message disappears and the list according to AK-1 appears.
- **AK-8:** **Given** the catalog is being loaded, **when** it is not yet available, **then** I see a loading message that is announced to screen readers, and neither an error message nor an empty list.
- **AK-9:** **Given** the catalog can be loaded but contains no materials, **when** I open the app, **then** I see a message “Katalog ist leer” (Catalog is empty) instead of an empty page.
- **AK-10:** **Given** the overview, **when** I view it on an iPhone viewport (width 320–430 px), **then** no horizontal scrolling is necessary and every tappable entry is at least 44 × 44 CSS pixels in size (gloves, WCAG 2.2 AA).

## Notes / open questions
- Dependency: AK-3 requires a detail view (US-003); until then, a placeholder target is sufficient in the test. Otherwise, US-001 can be delivered on its own (scaffold: load catalog, list).
- The demo catalog comprises about 30–60 materials from the groups steels, stainless steels and aluminum, from license-free, public sources. The sources are documented in the catalog.
- The catalog format is also the contract for later shared use with a partner application (extension after release 1, see vision; not an acceptance criterion of this story).
- PO decision (2026-12-09): Sorting by material group, then material number. The field “Werkstoffnummer” (material number) applies to all entries; for aluminum, it contains the EN AW number. All added AKs are confirmed.
