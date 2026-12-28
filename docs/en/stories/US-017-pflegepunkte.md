---
id: US-017
titel: Maintenance items – pin actions, maskable icon, comment on the header
feature: F-05
prioritaet: kann
status: released
nfr: [NFR-02, NFR-08]
---

# US-017: Maintenance items – pin actions, maskable icon, comment on the header

> English version of [`docs/stories/US-017-pflegepunkte.md`](../../stories/US-017-pflegepunkte.md). The German file is the source.

**As a** team, **we want to** secure the supply chain of the CI, provide the app icon correctly for masking platforms as well, and document the header code clearly **so that** release 2 does not carry over any known small debts from release 1.

## Acceptance criteria
- **AK-1:** **Given** the workflow files under `.github/workflows/`, **when** the check chain runs, **then** every `uses:` entry refers to a full commit SHA (40 hex characters), optionally with a version comment; local references (`./…`) are exempt; an entry with a tag or branch makes the check fail, stating file and line.
- **AK-2:** **Given** the `manifest.webmanifest`, **when** the check chain runs, **then** it contains at least one icon with `purpose: "maskable"` (192 and 512 px), separate from the icons with `purpose: "any"` (no combined “any maskable”).
- **AK-3:** **Given** the image file of the maskable icon, **when** its content is checked, **then** the background fills the entire area without a transparent border, and all pixels of the logo mark lie within the safe zone (central circle with a diameter of 80% of the edge length).
- **AK-4:** **Given** the existing iOS icon (`apple-touch-icon`, 180 px), **when** the check chain runs, **then** it is still present, square and without transparency (regression; iOS does its own masking).
- **AK-5:** **Given** a new workflow file or a change to `uses:`, **when** the pull request is checked, **then** a reference that is not pinned is detected by AK-1 and prevents the merge (CI as a gate).

## Notes / open questions
- PO decision (2026-12-09): The added edge-case AKs (AK-4, AK-5) are confirmed.
- INVEST: size S; can be delivered independently; the three items are small and bundled only because of their common origin (review of release 1); can be split into individual stories if necessary. Priority “kann” (could), since there is no user value for iPhone (the maskable icon affects only Android).
- **Review item, not an AK (cannot be checked automatically):** The comment at the top of `src/app/AppShell.tsx` should specify that centering the title “across the entire bar” applies only with sufficient width (container from 34 em); in iPhone portrait mode (320–430 px, normal font), the header wraps depending on the space or centers the title only in the space next to the language switcher. The developer checks the wording against the actual behavior (line wrapping and centering) and the reviewer confirms it. No change in behavior.
- Pinning creates maintenance effort when updating the actions; the architect defines the procedure (manually per release or a tool) in the plan; a new tool needs a justification in the plan.
- Working method (lesson from release 1): preview and manual test on the iPhone: home screen icon remains unchanged and not gray; header at 320 px and 200% text size without sideways scrolling.
