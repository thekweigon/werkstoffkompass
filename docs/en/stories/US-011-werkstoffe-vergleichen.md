---
id: US-011
titel: Compare two materials side by side
feature: F-04
prioritaet: kann
status: zurueckgestellt
nfr: [NFR-03, NFR-07, NFR-08, NFR-09, NFR-12]
---

# US-011: Compare two materials side by side (deferred)

> English version of [`docs/stories/US-011-werkstoffe-vergleichen.md`](../../stories/US-011-werkstoffe-vergleichen.md). The German file is the source.

**As a** skilled worker, **I want to** see two materials with their composition side by side **so that** I can recognize differences between a material and a possible alternative at a glance.

## Acceptance criteria
- **AK-1:** **Given** the detail view of a material A, **when** I choose “Vergleichen” (Compare), **then** I can select a second material B from the catalog (with search as in the overview); A cannot be selected.
- **AK-2:** **Given** A and B are selected, **when** the comparison view appears, **then** it shows the material number, short name, material group and standard for each material, as well as a table with one row for each alloying element listed in at least one of the two materials, and one column each for A and B.
- **AK-3:** **Given** the comparison table, **when** it is displayed, **then** the content in each cell is shown as in US-003 AK-2 (range, ≤, ≥, fixed value, “Rest” (balance)) and formatted according to the language of the app (US-004 AK-4).
- **AK-4:** **Given** an element occurs in only one of the two materials, **when** the table is displayed, **then** the cell of the other material shows “–” with the text “nicht aufgeführt” (not listed) spoken by VoiceOver.
- **AK-5:** **Given** the table, **when** it is built, **then** the elements of A come first in catalog order, followed by those that occur only in B in their catalog order.
- **AK-6:** **Given** the comparison view has its own address (e.g. `#/compare/<idA>/<idB>`), **when** I open it directly or navigate back, **then** the same comparison appears, and the app's back button and the back gesture lead back to where I came from (US-003 AK-4, AK-10).
- **AK-7:** **Given** an address with an unknown material identifier or the same identifier twice, **when** I open it, **then** “Werkstoff nicht gefunden” (Material not found) appears with a button to the overview (US-003 AK-8).
- **AK-8:** **Given** the comparison view, **when** it is displayed, **then** the data source for each material as text and the note “Demodaten ohne Gewähr” (demo data without guarantee) are present (US-003 AK-7).
- **AK-9:** **Given** the comparison view, **when** it is operated with VoiceOver, **then** the table is marked up with column headers (`th scope="col"` with material number and short name) and row headers (element).
- **AK-10:** **Given** an iPhone viewport (320–430 px) and 200% text size, **when** the table is displayed, **then** no horizontal scrolling of the page is necessary and all controls are at least 44 × 44 CSS pixels in size.
- **AK-11:** **Given** the app is offline (F-03), **when** I open a comparison, **then** it works unchanged (NFR-12).
- **AK-12:** **Given** German and French, **when** `scripts/check.sh` runs, **then** no comparison view texts are missing in either language (US-004 AK-6).

## Notes / open questions
- INVEST: size M; builds on US-003 (and optionally US-009 for entry via links); can be delivered independently. Priority “kann” (could), because the scope has to be confirmed by the PO.
- **Deferred** (PO decision, 2026-12-09): The side-by-side comparison is not part of release 2. The story is kept as a draft for a later release and is not implemented until the PO approves it; the status remains `neu` (new).
- Not included: comparison of more than two materials, rating (“better/worse”), calculation of equivalents.
- ADR-0004: add route `compare` (named only).
- Working method (lesson from release 1): preview and manual test on the iPhone: comparison of a steel with an aluminum (many elements on one side only), 320 px width, 200% text size, VoiceOver, back navigation.
- **Project closure (PO decision, 2026-12-29):** The Material Compass is not developed any further and remains only the companion repository to the book. The story is not implemented any further; status `zurueckgestellt` (deferred).
