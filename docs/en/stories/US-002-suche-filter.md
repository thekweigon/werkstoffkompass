---
id: US-002
titel: Search and filter materials
feature: F-01
prioritaet: muss
status: released
nfr: [NFR-03, NFR-06, NFR-07]
release: "0.1.0 (2026-12-09)"
aenderung: "Release 2 (PO decision, 2026-12-10): AK-12 to AK-15"
---

# US-002: Search and filter materials

> English version of [`docs/stories/US-002-suche-filter.md`](../../stories/US-002-suche-filter.md). The German file is the source.

**As a** skilled worker, **I want to** search for a material in the overview and filter the list **so that** I can quickly find a specific material (time requirement: NFR-06).

## Acceptance criteria
- **AK-1:** **Given** the overview, **when** I enter a search term, **then** the list shows only materials whose material number, short name or equivalent designation contains the term as a substring. Exception: terms in the notation of a material number (AK-12; change in release 2).
- **AK-2:** **Given** the search, **when** I write upper/lower case, spaces, dots or hyphens differently (e.g. `14301` instead of `1.4301`, `x5crni1810` instead of `X5CrNi18-10`), **then** the search returns the same results as the standardized notation; these four differences are ignored in the comparison. Exception: a term with a dot in the notation of a material number is handled according to AK-12 and therefore does not necessarily return the same results as the same term without a dot (change in release 2).
- **AK-3:** **Given** the overview, **when** I choose a material group as a filter, **then** the list shows only materials of this group.
- **AK-4:** **Given** the overview, **when** I choose an alloying element as a filter, **then** the list shows only materials for which this element is listed in the element table of the catalog.
- **AK-5:** **Given** search and filters are set, **when** the list is updated, **then** it shows only materials that meet all the conditions set (AND combination).
- **AK-6:** **Given** no material matches, **when** the list is updated, **then** I see the note “Keine Treffer” (No results) and a button that resets search and filters with one action; after that, the complete list appears.
- **AK-7:** **Given** search or filters change the list of results, **when** the list has been updated, **then** a live region (`aria-live`) contains the number of results, which VoiceOver announces (also with 0 results).
- **AK-8:** **Given** the search field is empty or contains only spaces, **when** I look at the overview, **then** it is not restricted by the search term (all materials, subject to any filters set).
- **AK-9:** **Given** search or filters are set, **when** I clear the search field or remove the filters one by one, **then** the list is expanded again accordingly.
- **AK-10:** **Given** the overview, **when** I operate the search field and filters, **then** the list updates without a page change, the controls are at least 44 × 44 CSS pixels in size and have visible labels (WCAG 2.2 AA).
- **AK-11:** **Given** the filter selection for material group and alloying element, **then** it offers only values that occur in the catalog and shows them in the selected language (US-004).
- **AK-12:** **Given** the overview, **when** I enter a search term that, after removal of leading and trailing spaces, begins with a digit, consists only of digits, dots and spaces and contains at least one dot (e.g. `1.4`, `1.43`, `1.4301`, `1.4 301`), **then** the list shows only materials whose material number, after the normalization from AK-2, **begins** with the normalized term; short name and equivalent designations are not searched in this case (example: `1.4` shows 1.4301, but not 1.7225 / 42CrMo4). (Change in release 2, PO decision, 2026-12-10)
- **AK-13:** **Given** a search term without a dot, **when** I enter it (e.g. `14301`, `4140`, `14`), **then** AK-1/AK-2 apply unchanged: substring in material number, short name and equivalent designation (example: `4140` finds 1.7225 via AISI 4140). (Change in release 2, PO decision, 2026-12-10)
- **AK-14:** **Given** a search term with a dot that does not have the form from AK-12 (dot at the beginning such as `.43`, letters such as `x5.crni`, only dots such as `.`), **when** I enter it, **then** it does not count as a material number and is handled according to AK-1/AK-2 (or AK-8 if nothing is left after normalization). (confirmed by PO, 2026-12-10)
- **AK-15:** **Given** a search term according to AK-12 and filters set (group, element, standards system according to US-010), **when** the list is updated, **then** AK-5 applies (AND combination), the live region states the actual number of results (AK-7), and if there are no results (e.g. `1.9`), “Keine Treffer” and the reset button appear (AK-6). (confirmed by PO, 2026-12-10)

## Notes / open questions
- Dependency: US-002 builds on the list from US-001.
- PO decision (2026-12-09): Search across material number, short name and equivalent designations; upper/lower case, spaces, dots and hyphens are ignored. Element filter: one element, “contains”. Minimum content and multiple selection are later extensions. All added AKs are confirmed.
- PO decision (2026-12-10, manual test on iPhone, variant A): The search “1.4” also showed 1.7225 (42CrMo4), because “14” is contained in AISI “4140”. If the term contains a dot (notation of a material number), only the material numbers are searched, from the beginning (AK-12). Without a dot, everything stays as before (AK-13).
- How the change is tracked: The story was released with 0.1.0; for the change, the status is `in-arbeit` (in progress) (change in release 2) until AK-12 to AK-15 have been implemented, tested and approved. AK-1 to AK-11 and their tests remain valid; AK-1/AK-2 only mention the exception according to AK-12.
- Consequences (defined, see AK-12): The prefix is compared on the normalized values, so `1.4` finds a number “1.4xxx”, but `11.4` also finds a “1.14xx” (not an error, since there are no material numbers with two digits before the dot). Aluminum numbers (“EN AW-6082”) neither contain a dot nor begin with digits; they are found with terms without a dot (`6082`, `aw6082`), not with terms with a dot. In the demo catalog, short names and equivalent designations contain no dots, so nothing becomes impossible to find.
- The standards system filter (US-010) is a filter according to AK-5; it works independently of the search term.
- The existing test `src/domain/search.test.ts` (AK-1, `number.slice(1, 4)` = `.43`) stays green according to AK-14.
- PO decision (2026-12-10): AK-14, AK-15 and the consequence for aluminum numbers (`1.050` no longer finds “EN AW-1050A”) confirmed.
