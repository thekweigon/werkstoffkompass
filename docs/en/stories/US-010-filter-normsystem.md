---
id: US-010
titel: Filter by standards system
feature: F-04
prioritaet: soll
status: released
nfr: [NFR-03, NFR-06, NFR-07, NFR-09]
---

# US-010: Filter by standards system

> English version of [`docs/stories/US-010-filter-normsystem.md`](../../stories/US-010-filter-normsystem.md). The German file is the source.

**As a** skilled worker, **I want to** narrow the overview down to materials with a designation in a specific standards system (e.g. AISI) **so that** I only see materials for which I know an equivalent in the system I need right now.

## Acceptance criteria
- **AK-1:** **Given** the overview, **when** I choose a standards system as a filter, **then** the list shows only materials that have at least one equivalent designation in this system.
- **AK-2:** **Given** the filter selection “Normsystem” (standards system), **then** it offers only systems that occur in the catalog, in alphabetical order, and shows the system names untranslated.
- **AK-3:** **Given** search, group filter, element filter and standards system are set, **when** the list is updated, **then** it shows only materials that meet all conditions (AND, US-002 AK-5).
- **AK-4:** **Given** a standards system is selected, **when** I open a material and navigate back or open the address again, **then** filters, search and scroll position are kept (US-003 AK-4); the filter is in the address as a parameter (e.g. `system=AISI`).
- **AK-5:** **Given** the address contains a standards system that does not occur in the catalog, **when** I open it, **then** the filter is ignored and the list is displayed without this restriction, without an error message.
- **AK-6:** **Given** no material matches, **when** the list is updated, **then** “Keine Treffer” (No results) appears with a button that also resets the standards system filter (US-002 AK-6); removing the filter expands the list again (US-002 AK-9).
- **AK-7:** **Given** the list of results changes, **when** it has been updated, **then** the live region announces the number of results, also with 0 (US-002 AK-7).
- **AK-8:** **Given** the catalog does not contain a single equivalent designation, **when** I look at the overview, **then** the filter “Normsystem” is not offered (no empty selection).
- **AK-9:** **Given** the filter, **when** I operate it, **then** it is visibly labeled, at least 44 × 44 CSS pixels in size, and the list updates in at most 100 ms with 60 materials (NFR-06), without a page change; label in German and French (US-004 AK-6).

## Notes / open questions
- PO decision (2026-12-09): The added edge-case AKs (AK-2, AK-5, AK-8) are confirmed.
- INVEST: size S; builds on US-002; independent of US-009.
- PO decision (2026-12-09): The filter “Normsystem” is part of the scope of release 2.
- Note: The search across equivalent designations already exists (US-002 AK-1) and remains unchanged; the filter complements it.
- ADR-0004: `OverviewQuery` is extended with `system` (addition to the ADR recommended). No schema change necessary; the list of systems results from the data.
- Working method (lesson from release 1): preview and manual test on the iPhone: choose filter, navigate back, open the address with the filter again (also from the home screen app), light/dark, VoiceOver announces the number of results.
