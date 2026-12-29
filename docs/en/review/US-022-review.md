# Review US-022 and release 0.3.0

> English version of [`docs/review/US-022-review.md`](../../review/US-022-review.md). The German file is the source.

- Subject: changes since release 0.2.0 – US-022 “English as a third language” and release preparation 0.3.0.
- The layout part of US-022 (composition table, language switcher, header bar, detail view, specs for US-003) had previously been reviewed and approved in two rounds (pull request #1).
- Basis of the review: CLAUDE.md, US-022, US-004, ADR-0003, NFR.
- Date: 2026-12-28 · Result: **APPROVED** (no blockers)

## Result at a glance

- **Language detection (AK-1):** English is added solely through the language files (`meta.json` with `status: beta`), detection via the primary language subtag works for `en`; US-004/AK-1 continues to apply to all other device languages. Only a choice made by the user is saved – users of an English device without their own choice see English after the update (stated in the release notes).
- **Completeness (AK-6):** Stage 25 treats every non-source language alike; all lock files for `en` are present.
- **Test setup:** Unit and E2E tests run with a German device language by default; specs with a “foreign” device language now use `it-IT`.
- **Security:** no new dependencies, no change to CSP or headers, no logging, no secrets.
- **Documentation:** CHANGELOG, release notes and manual test 0.3.0 consistent; English versions brought up to date.

## Findings

### Important
- **W-1 Names in the English documents:** The new files under `docs/en/` take over from the German originals the first name of the PO and the account name of the repository owner (among others `docs/en/house-rules.md`, construction diary, raw texts chapters 11–13). The same places are already in the public companion repository. A PO decision is needed before bringing them into the companion repository.
- **W-2 Test for US-022/AK-6:** `e2e/us-022-english.spec.ts` only compares today's keys of `de` and `en`, but does not check that `scripts/check.sh` fails when an English text is missing. The behavior is covered in general by `scripts/check.d/lib/i18n-check.test.mjs` (US-004/AK-6, with French). Follow-up task: test `US-022/AK-6` with languages from the register and a temporary copy.

### Notes
- **H-1:** The 320 px check for English is in specs for US-003 and US-004; add `US-022/AK-5` to the names there.
- **H-2:** The test for AK-3 checks only number and short name; add standard, source and designations or refer to US-004/AK-3.
- **H-3:** `it-IT` is hard-coded as the “unsupported device language”; use a precondition or a code that is safely unknown.
- **H-4:** Adjust test counts and date in the release notes to the final state (done with the final check run).

## Acceptance by the tester (2026-12-28)
ACCEPTED. Full chain green; regression tests for US-002, US-009 and US-014 in English added. Finding F-1 (the date in manual test step 5 was with the detail view instead of the overview) corrected.
