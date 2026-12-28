---
id: US-014
titel: Page title for each view
feature: F-05
prioritaet: soll
status: released
nfr: [NFR-03, NFR-09]
---

# US-014: Page title for each view

> English version of [`docs/stories/US-014-seitentitel.md`](../../stories/US-014-seitentitel.md). The German file is the source.

**As a** skilled worker who uses VoiceOver or switches between apps, **I want** each view to have its own meaningful page title **so that** I know where I am (WCAG 2.2, criterion 2.4.2).

## Acceptance criteria
- **AK-1:** **Given** the overview, **when** it is displayed, **then** `document.title` is “Werkstoffübersicht – Werkstoffkompass” (Material overview – Material Compass) (German) or the French equivalent.
- **AK-2:** **Given** the detail view of a material, **when** it is displayed, **then** the title is “<Werkstoffnummer> <Kurzname> – Werkstoffkompass” (<material number> <short name> – Material Compass) (e.g. “1.4301 X5CrNi18-10 – Werkstoffkompass”); number and short name are untranslated.
- **AK-3:** **Given** an address with an unknown material identifier, **when** “Werkstoff nicht gefunden” (Material not found) appears, **then** the title is “Werkstoff nicht gefunden – Werkstoffkompass”.
- **AK-4:** **Given** the catalog is still loading, cannot be loaded or is empty, **when** the respective view appears, **then** the page has a title without placeholders or “undefined”: loading and error states show “Werkstoffkompass”, and for a detail address additionally the view name “Werkstoff” (Material).
- **AK-5:** **Given** I navigate between views (forward, back, open address directly), **when** the view changes, **then** the title changes with it (US-003 AK-4, AK-5).
- **AK-6:** **Given** I change the language, **when** the view is rendered again, **then** the title also switches to the selected language without reloading (US-004 AK-2).
- **AK-7:** **Given** any view, **when** the automatic accessibility check runs, **then** the rule “page has a non-empty title” (axe `document-title`) passes in every view, in both languages, in light and dark mode.
- **AK-8:** **Given** new views from later stories (e.g. comparison, US-011), **when** they are added, **then** a test checks that every route provides a title; a route without a title makes the check chain fail.
- **AK-9:** **Given** French and German, **when** `scripts/check.sh` runs, **then** no title texts are missing in either language (US-004 AK-6, NFR-09).

## Notes / open questions
- INVEST: size S; can be delivered independently; touches overview and details (F-01) and the text catalogs.
- PO decision (2026-12-09): Form of the title “<Ansicht> – Werkstoffkompass” (<view> – Material Compass), for details “<Nummer> <Kurzname> – Werkstoffkompass” (<number> <short name> – Material Compass) (AK-1 to AK-3). The added edge-case AKs (AK-4, AK-8) are confirmed. On iOS, the title appears in the tab switcher and in the history, among other places.
- Note on AK-8: As long as US-011 is deferred, there is no comparison route; the check applies to all existing routes.
- Source: review note on release 1 (STATUS.md, backlog); the static version in `index.html` (“Werkstoffkompass”) remains as the title before the scripts start.
- Working method (lesson from release 1): preview and manual test on the iPhone: check the title in the Safari tab switcher and in the history, VoiceOver when the page changes.
