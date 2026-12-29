# Product vision

> English version of [`docs/vision.md`](../vision.md). The German file is the source.

**For** skilled workers in the metalworking industry **who**, on the move at the machine or in the workshop, need to know quickly what defines a material, the Material Compass **is a** mobile reference app **that** displays standardized metal alloys with their metadata and alloying elements including content in a clear, searchable and filterable way. **Unlike** standard sheets, reference table books or desktop databases, **it offers** quick help directly on the smartphone, multilingual and accessible.

## Project closure (PO decision, 2026-12-29)

The Material Compass is complete. It is **not developed any further** and now serves only as the **companion repository to the book**. The last state is release 0.3.1 (closure); after that the repositories are archived (read-only).

- **Production:** remains reachable for the time being, **frozen** on release 0.3.0 behind the access protection. Nothing is delivered any more.
- **Open stories** (US-011, US-018, US-019, US-021) are deferred. The goals and extensions below describe the state at closure and are no longer pursued.
- **Languages:** German (source), French and English; French and English remain “beta” (not checked for subject-matter accuracy by a human).

## Goals
- Display materials from a stored catalog in an overview.
- Search and filter materials.
- Display the details of a material: metadata as well as alloying elements with content.
- Multiple languages: German (source) and French in the first release.
- Accessible operation.
- An extensible architecture: the app will be expanded in further steps.
- From release 2: offline use (e.g. in halls without reception), equivalents in other standards and standards comparison within the scope of the demo catalog, French texts checked by a subject-matter expert (scope confirmed by the PO, 2026-12-09).

## Non-goals (deliberately excluded)
- User accounts and login in the app as well as personal data in the app (PO decision, 2026-12-21). Access to the app is separate from this: access protection placed in front of the app by the operator (see the constraint “Access”) limits it to invited people.
- Real standard data subject to licensing (license-free demo data from public sources is used)
- Other platforms besides iOS (no focus, but not ruled out)
- Additionally not in release 2: large catalog with real standard data, device functions (camera, push), voice control, further languages, connection to measuring devices, research by AI (see “Later”)

Note: “Offline use” was a non-goal of release 1 (online use was enough) and is a goal from release 2 (feature F-03).

## User groups / personas
| Persona | Description | Most important tasks |
|---|---|---|
| Skilled worker (metalworking) | works in production, often wearing gloves, little time, uses the smartphone as quick help | find a material by a designation, look up composition and key data |

## Constraints
- Platform(s): focus on iOS (iPhone), delivered as a web app (PWA) via Safari and added to the home screen; release 1 online only, from release 2 also usable offline; no server (PO decision, 2026-12-09)
- Budget / operation: release 1 finished in at most 2 days
- Data: license-free demo data from public sources, delivered with the app as a static catalog file; material groups steels, stainless steels and aluminum (PO decision, 2026-12-09)
- Languages: German (source) and French
- Access (PO decision, 2026-12-21): production and previews are protected permanently, also after the presentation, by access protection placed in front of the app by the operator (one-time PIN by email, service of the hosting provider, ADR-0012). Only invited people reach the app. The app itself has no user accounts and stores no personal data.
- Legal: accessibility required (WCAG 2.2 AA). Privacy (PO decision, 2026-12-21): the app itself does not process any personal data. The access protection, however, processes the email addresses of the invited people as well as access data at the hosting provider; the GDPR is therefore relevant (the previous statement “not relevant” no longer applies). A notice in the invitation email, maintenance of the list only by the PO, and retention according to the hosting provider's standard period have been decided (PO decision, 2026-12-21, see Open points); the period itself and a data processing agreement still have to be checked.

## Design (specifications by the PO, 2026-12-09)
- Brand, logo, colors, font: no specifications, the team designs freely.
- Style: like an iOS app (system font, lists and navigation following iOS conventions).
- Light/dark: follows the system setting, dark mode is mandatory.
- Environment of use: nothing special beyond the persona (gloves, workshop → large tap targets, high contrast).
- App icon and name on the home screen: free, proposal by the team.
- Colors and fonts are kept centrally as design variables so that they can easily be changed later.

## Foreseeable extensions (after release 1)
These extensions were not part of release 1. The architecture must make them possible without the app having to be rebuilt (stated by the PO, 2026-12-09).

**Release 2 (scope confirmed by the PO, 2026-12-09)**
- Offline use (F-03)
- Equivalents in other standards, references to materials with the same designation and the filter “Normsystem” (standards system), within the scope of the demo catalog (F-04); the side-by-side comparison is postponed
- Prepare the subject-matter check of the French texts and then remove the beta note (F-02)
- Improvements from the review of release 1 (F-05)

**Later (not in release 2)**
- Device functions (e.g. camera/scan, push notifications)
- Large, editorially maintained catalog with real standard data
- Calculation (comparing materials and finding equivalents belong to release 2, as far as described in F-04)
- Voice control for the search and reading answers aloud
- Further languages
- Closer integration with a partner application: shared catalog and data exchange
- Integration with measuring devices
- Research of background information about the alloy on the web or by AI

## Open points
- PO decision (2026-12-09): Release 2 covers all features in the order F-05, F-03, F-04, French check. Catalog separate from the app with a background check; standards comparison as equivalents, references and the filter “Normsystem” (side-by-side comparison postponed); French may be released as beta.
- PO decision (2026-12-09): Page title format, fallback order for catalog texts, no age threshold for the catalog version, NFR-12 to NFR-14, ways-of-working gates and the added edge-case acceptance criteria are confirmed.
- PO decision (2026-12-21): The access protection (ADR-0012) stays permanently; the vision and F-03 have been adapted. Privacy: notice as a short text in the invitation email, no story; a notice in the app only once the circle grows beyond acquaintances. NFR-04 (privacy) applies again (`docs/nfr.md`). Only the PO maintains the invitation list. Access logs: standard period of the hosting provider, no storage of our own, no export. Samples and procedures are in `docs/manual/hosting-cloudflare.md`.
- Open (will be clarified toward the end of release 2): reviewer and format of the review list for French (US-012).
