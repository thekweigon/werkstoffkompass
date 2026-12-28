---
id: US-016
titel: Consistent fallback for missing catalog texts
feature: F-05
prioritaet: soll
status: released
nfr: [NFR-03, NFR-09]
---

# US-016: Consistent fallback for missing catalog texts

> English version of [`docs/stories/US-016-rueckfall-katalogtexte.md`](../../stories/US-016-rueckfall-katalogtexte.md). The German file is the source.

**As a** skilled worker, **I want** a missing group or element name never to appear as a technical key **so that** I see readable information even with a new catalog whose texts have not been translated yet.

## Acceptance criteria
- **AK-1:** **Given** the name of a material group is missing in the selected language, but not in German, **when** the group is displayed (overview, details, filter), **then** the German name appears.
- **AK-2:** **Given** the name of a material group is missing in the selected language and in German, **when** the group is displayed, **then** the group identifier from the catalog appears (e.g. `steel`), never a key such as `group.steel`.
- **AK-3:** **Given** the name of an alloying element is missing in the selected language, but not in German, **when** the element is displayed (element table, element filter), **then** the German name appears.
- **AK-4:** **Given** the name of an alloying element is missing in both languages, **when** the element is displayed, **then** the element symbol appears (e.g. `Xx`), never a key such as `element.Xx`.
- **AK-5:** **Given** a catalog with an unknown group and an unknown element (fixture), **when** I go through the overview, filter selection and detail view in both languages, **then** no technical key (`group.`, `element.`, `undefined`) appears anywhere (test across all views).
- **AK-6:** **Given** a German fallback text in the French view, **when** it is displayed, **then** the surrounding element is marked with `lang="de"` so that VoiceOver reads it in German (WCAG 3.1.2).
- **AK-7:** **Given** the filter selection, **when** fallback texts are included, **then** the selection remains sorted and operable (US-002 AK-11).
- **AK-8:** **Given** a catalog text is missing in the French translation, **when** `scripts/check.sh` runs, **then** the check still fails and states the key (US-004 AK-6); the fallback does not change the check chain.

## Notes / open questions
- INVEST: size S; can be delivered independently; relevant as soon as the catalog is no longer delivered together with the app (F-03: stored version, later server).
- PO decision (2026-12-09): Order of the fallback “selected language, then German (source), then identifier or symbol”; consistent with ADR-0003. The added edge-case AKs (AK-6, AK-7) are confirmed.
- Applies only to catalog texts (`group.<id>`, `element.<symbol>`); missing interface texts remain errors in the test (ADR-0003).
- Working method (lesson from release 1): preview with a test catalog (branch preview only), manual test in French including VoiceOver pronunciation of the fallback text.
