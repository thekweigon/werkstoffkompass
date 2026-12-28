---
id: US-013
titel: List French as reviewed after approval
feature: F-02
prioritaet: soll
status: released
nfr: [NFR-09]
---

# US-013: List French as reviewed after approval

> English version of [`docs/stories/US-013-franzoesisch-freigabe.md`](../../stories/US-013-franzoesisch-freigabe.md). The German file is the source.

**As a** product owner, **I want** the beta label for French to be dropped only once the subject-matter review has been approved and documented **so that** the status “reviewed” is traceable and not set by accident.

## Acceptance criteria
- **AK-1:** **Given** an approval record exists (file under `docs/review/` with date, version hash of the reviewed texts, result “freigegeben” (approved) and role of the reviewing person) and the version hash matches the current French texts, **when** the status of French is set to `released`, **then** the check chain passes without a beta warning from the translation check (stage 25).
- **AK-2:** **Given** the status is `released`, but the record is missing or its version hash does not match the current French texts, **when** `scripts/check.sh` runs, **then** the check fails and names the keys that have been changed or added since the approval (PO decision, 2026-12-09).
- **AK-3:** **Given** the review resulted in change requests, **when** the French texts have been adjusted, **then** the lock is regenerated, the review list (US-012) is regenerated, and the approval is valid only with a record for the new version.
- **AK-4:** **Given** status `released`, **when** I operate the app in both languages, **then** there is no visible beta note in the app, neither before nor after (regression for US-004; the interface does not change through this story).
- **AK-5:** **Given** the documentation (README, user manual, release notes, architecture documentation), **when** the documentation check script runs, **then** it no longer contains any statement that French is beta or has not had a subject-matter review; this applies only after approval and is asked as a check item before the merge.
- **AK-6:** **Given** a French text added later without a review, **when** `scripts/check.sh` runs, **then** AK-2 applies; the review list “since last approval” (US-012 AK-8) returns exactly these keys (consequence of AK-2, PO decision, 2026-12-09).

## Notes / open questions
- PO decision (2026-12-09): The added edge-case AKs (AK-3, AK-5) are confirmed.
- INVEST: size S; **requires the subject-matter review by a human** and can only be completed after that; until then, the story remains in the PO's hands. Depends on US-012.
- PO decision (2026-12-09, from US-004): No visible beta note in the app; “beta” is an internal status (`status: "beta"` in `src/i18n/locales/fr/meta.json`).
- To be updated after approval: `docs/manual/bedienung.md` (“not yet reviewed by a subject-matter expert (beta)”), `README.md`, release notes, ADR-0003 (consequence “internally considered `beta`”) and arc42 section 11 (risk “French texts close to machine translation”). ADR-0003 and arc42 are the architect's responsibility.
- PO decision (2026-12-09): A new, unreviewed French text after the approval makes the check chain fail (AK-2), so that unreviewed texts are never delivered under the status “reviewed”; new texts trigger a review of the difference.
- PO decision (2026-12-09): Release 2 may be published with beta status; this story is completed only after the human review (follow-up delivery).
- Working method (lesson from release 1): check the release notes before the merge (status of French, known limitations). No manual test of the interface on the iPhone necessary (no change), but a spot check of the French view on the preview.
