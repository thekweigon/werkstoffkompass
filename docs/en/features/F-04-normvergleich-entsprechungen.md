---
id: F-04
titel: Standards comparison and equivalents
stories: [US-009, US-010, US-011]
---

# F-04: Standards comparison and equivalents

> English version of [`docs/features/F-04-normvergleich-entsprechungen.md`](../../features/F-04-normvergleich-entsprechungen.md). The German file is the source.

## Description
For a material, the skilled worker sees the equivalents in other standards systems (within the scope of the demo catalog: AISI, UNS, AA), finds materials via a standards system and can, if the PO wants this, compare two materials side by side. All statements are approximations for orientation, not statements of equivalence (see `docs/data/katalog-quellen.md`).

## Benefit
Anyone who knows a designation from another system (e.g. AISI 304) or is looking for a substitute gets to the right material faster and recognizes differences in the composition.

## Scope limits
- Only data from the demo catalog; no real standards data that require a license, no equivalence rating (equivalent/similar), no calculation.
- No comparison of more than two materials, no mechanical properties (not in the catalog).
- The search for equivalent designations already exists (US-002 AK-1) and is not specified again.

## Stories and order
1. US-009 Equivalents in the detail view (by standards system, with links to materials with the same designation) – size M
2. US-010 Filter by standards system – size S
3. US-011 Compare two materials side by side – size M, priority “kann” (could), **deferred** (not in release 2)

PO decision (2026-12-09): Release 2 comprises equivalents per standards system, links to materials with the same designation (US-009) and the filter “Normsystem” (standards system) (US-010). Wording: “Entsprechungen in anderen Normen” (Equivalents in other standards) with the note “Näherung ohne Gewähr” (approximation without guarantee). US-011 is deferred.

## Data situation in the demo catalog (finding, catalog version 2026-12-09)
- 36 of 41 materials have exactly one equivalent designation; 3 standards systems occur: AISI (22), AA (13), UNS (1).
- Exactly one designation (AISI 1045) has two materials; all others are unique. Cross-references between materials would therefore hardly be visible with the demo catalog.
- A meaningful function needs more data, above all further UNS entries and possibly further systems. The data team delivers this via pull request according to `docs/data/katalog-liefervertrag.md`; the PO decides whether this is wanted in release 2.

## Effects on the catalog format and delivery contract
- **PO decision (2026-12-09): minimal variant.** The data team optionally delivers more UNS entries via pull request. Schema v1.0.0 remains unchanged. The delivery contract is extended with (a) the list of permitted standards systems with fixed spelling (today `AISI`, `UNS`, `AA`), (b) the rule “at most one entry per material for each combination of system and value” and (c) a data rule in check stage 26 (`system` from the list). The data team delivers further systems or designations via pull request; the app does not have to be changed for this (filter list and display are derived from the data).
- **Extended variant (not chosen, only if there is more domain logic later):** A compatible schema extension 1.1.0, e.g. a catalog field `designationSystems[]` (`id`, `order`) analogous to `groups` for order and filter list. Older app versions must ignore unknown additional fields (see US-015 AK-8). That would be a contract change according to ADR-0002 and needs coordination with the data team.
- Not planned: explicit cross-references between materials in the catalog or quality levels (“equivalent”, “similar”); that would be schema v2 or a larger 1.x extension and a new business rule that the PO would first have to define.
- Names of standards systems are proper names and are not translated (analogous to F-02 scope limits); interface texts for them are in the text catalog.

## Effects on the architecture (only named)
- ADR-0004: `OverviewQuery` gets `system`, a route `compare` would be added for US-011; extension of the router, no new ADR strictly necessary, addition to the ADR recommended.
- ADR-0002: with the extended variant, contract change 1.1.0.
- Domain logic remains framework-free in `src/domain/` (ADR-0005); number format and date only via `format.ts` (ADR-0003).
