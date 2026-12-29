# Review US-023: Secure the delivery from the Mac

> English version of [`docs/review/US-023-review.md`](../../review/US-023-review.md). The German file is the source.

- Subject: branch `claude/modest-allen-r07zk8`. Round 1: implementation T1–T3 and T5 (build ID, checks in `deploy.sh`, manual, architecture documentation). Round 2: corrections after round 1 and acceptance tests.
- Basis of the review: CLAUDE.md, US-023 (13 AK, PO decisions), plan `docs/plan/US-023.md`, ADR-0013, ADR-0010, ADR-0009, US-018, US-019, NFR.
- Date: 2026-12-28

## Round 1 (result: changes necessary)

| Finding | Content | Resolved by |
|---|---|---|
| B1 blocker | Opening `/build-id.json` directly in the browser delivered the app instead of the file via the service worker; step 8 of the manual could not be fulfilled that way. | `src/sw/strategy.ts`: `build-id.json` is always passed through to the network like `sw.js` (tests `US-023/AK-6`); stage 40 only checks the precache list now; ADR-0009, ADR-0013, plan corrected. |
| W1 important | The manual did not name all messages of `deploy.sh`; “nothing uploaded” applied across the board. | Manual extended; promise limited to messages that end that way; a test derives the messages from `deploy.sh`. |
| W2 important | An error of `is-production` counted as “preview” and switched off the production checks (AK-11). | Target determined once; only exit 0 and 1 count, otherwise abort “Ziel nicht ermittelbar” (target cannot be determined); regression tests with exit 2 and 137. |
| Acceptance F1 | The file count counted new folders as one file (AK-4). | `--untracked-files=all` in `deploy.sh` and `build-id.mjs`, regression tests. |
| Notes | macOS access prompts when searching for the clone; masking of credentials in the address untested; ADR-0013 outdated on the emergency path; emergency path in the hosting documentation and the Mac manual inconsistent; story status. | Manual extended; test for masking; ADR-0013 corrected; emergency path unified after PO decision; status at closure. |

## Round 2 (result: changes necessary, documentation and one safeguard only)

- **Important 1:** The hosting documentation left out the local check chain in the emergency path, US-018/AK-17 (3) required it. **PO decision (2026-12-28):** no check chain on the Mac as long as US-019 is open; only the state that was checked green under Linux in the release pull request is delivered. US-018 and hosting documentation adapted.
- **Important 2:** The tip “reload the page” in step 8 does not help at the first delivery, because the old service worker still controls the page. Replaced by a private window or first “Jetzt neu laden” (Reload now) in the app.
- **Note:** Exit 1 of `is-production` remains theoretically ambiguous. Additional safeguard: branch `main` without a production target aborts (“Ziel widersprüchlich”, contradictory target).
- **Note:** Plan outdated in some places – added.
- **Note:** Stage 40 depends on the output format of the minifier; a changed format turns the stage red (safe direction).

## Checked with a positive result

All checks run before the first call of Wrangler, without an emergency exit; the script never builds itself. Errors are handled explicitly, bash 3.2 compatible. Build ID deterministic, not in the precache, version of `sw.js` unchanged. Tests isolated in temporary repositories without network. No new dependencies, no addresses or credentials in the new text.

## Acceptance

Round 1: back to development (F1, F2, F3). Round 2: **ACCEPTED** – full check chain green (489 unit tests, 1701 E2E passed, 5 skipped), all 13 AKs with a test. Open are only proofs outside the check chain: manual test of the manual on the Mac (AK-7, bash 3.2, SSH) and first run in GitHub Actions (AK-5, not blocking).
