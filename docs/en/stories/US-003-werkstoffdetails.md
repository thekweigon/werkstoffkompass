---
id: US-003
titel: Show material details
feature: F-01
prioritaet: muss
status: released
nfr: [NFR-03, NFR-07]
release: "0.1.0 (2026-12-09)"
---

# US-003: Show material details

> English version of [`docs/stories/US-003-werkstoffdetails.md`](../../stories/US-003-werkstoffdetails.md). The German file is the source.

**As a** skilled worker, **I want to** see the details of a material **so that** I know its specifics, in particular the alloying elements and their content.

## Acceptance criteria
- **AK-1:** **Given** I have selected a material, **when** the detail view appears, **then** I see its metadata: material number, short name, material group, standard and, if available in the catalog, common equivalent designations (e.g. AISI).
- **AK-2:** **Given** the detail view, **when** it is displayed, **then** it contains a table with one row per alloying element of the catalog entry, with element symbol, element name and content in % by mass. Display of the content: range “min – max”, maximum only “≤ max”, minimum only “≥ min”, fixed value without a sign, base element “Rest” (balance).
- **AK-3:** **Given** the detail view, **when** it is displayed, **then** the order of the element rows matches the order of the elements in the catalog entry.
- **AK-4:** **Given** I have set search and filters in the overview and scrolled, **when** I navigate back from the detail view using the app's back button or the back gesture, **then** I see the overview with unchanged search, unchanged filter and unchanged scroll position.
- **AK-5:** **Given** the detail view has its own address (URL) for each material, **when** I open it directly (also in a new tab/freshly started app), **then** the material is displayed.
- **AK-6:** **Given** the detail view, **when** it is operated with VoiceOver, **then** the element table is marked up as a table with column headers (`th` with `scope`).
- **AK-7:** **Given** the detail view, **when** it is displayed, **then** the data source of the material is given as text (title, publisher, license) – without a link – together with a note that this is demo data without guarantee.
- **AK-8:** **Given** an address with an unknown material identifier, **when** I open it, **then** a message “Werkstoff nicht gefunden” (Material not found) appears with a button back to the overview.
- **AK-9:** **Given** the detail view was opened via a direct address and the catalog cannot be loaded, **when** the view appears, **then** I see the same error message with “Erneut versuchen” (Try again) as in US-001 AK-5.
- **AK-10:** **Given** the detail view is opened as an installed home screen app (without a browser bar), **when** I want to go back, **then** a visible back button is available in the app, at least 44 × 44 CSS pixels in size.
- **AK-11:** **Given** a catalog entry has no equivalent designations, **when** the detail view appears, **then** the equivalent designations field, including its label, is not displayed (no empty field, no “undefined”).

## Notes / open questions
- PO decision (2026-12-09): The source is displayed only as text, without a link, as long as the source URL is not publicly reachable (the link of the demo catalog points to the private repository). The URL stays in the data.
- PO decision (2026-12-09): The base element (“Rest”) comes first in the element table. Implemented via the catalog data (new delivery by the data team), not by re-sorting in the app (AK-3 stays: order as in the catalog).
- Dependency: AK-4 requires search/filters (US-002). Direct addresses on static hosting (AK-5) are an architecture question (e.g. addresses with `#`); the architect decides.
- Further fields (mechanical properties, typical applications) are not part of release 1; only the fields from AK-1/AK-2 apply (vision: metadata and alloying elements).
- PO decision (2026-12-09): Content display as in AK-2; missing equivalent designations are hidden; order of the elements as in the catalog. All added AKs are confirmed.
