---
id: US-019
titel: Check chain runs on macOS and never reports a false green
feature: F-05
prioritaet: muss
status: zurueckgestellt
nfr: [NFR-07, NFR-08]
---

# US-019: Check chain runs on macOS and never reports a false green

> English version of [`docs/stories/US-019-pruefkette-macos.md`](../../stories/US-019-pruefkette-macos.md). The German file is the source.

**As a** team, **we want** `scripts/check.sh` to check on a Mac with the preinstalled shell in exactly the same way as under Linux and to report red if it aborts **so that** a delivery from the Mac (fallback according to ADR-0010/ADR-0011) never relies on a check that did not run at all.

## Reason
Finding from 2026-12-12 (check run on the PO's Mac): Stage 15 (`scripts/check.d/15-guards.sh`) uses `mapfile`. The preinstalled bash 3.2 of macOS does not know this command. The file list then stays empty, every rule counts as passed, and the stage reports “Guards G1–G15 ohne Befund ✅” (Guards G1–G15 without findings). Under Linux (container, CI), the error does not occur.

## Acceptance criteria
- **AK-1:** **Given** a temporary copy of the project with an intentional violation of a guard rule, **when** stage 15 runs, **then** it reports red and names the rule (positive control).
- **AK-2:** **Given** `src/` contains source files, **when** the file list determined by a guard rule still stays empty, **then** stage 15 reports red with a note about the empty list instead of counting the rule as passed.
- **AK-3:** **Given** a check stage aborts unexpectedly (unknown command, syntax error, unreadable file, a tool ends with an error status), **when** `scripts/check.sh` runs, **then** this stage reports ❌ with a note about the abort, `check.sh` ends with exit ≠ 0, and no stage reports “ohne Befund” (without findings) or ✅ if it did not run completely. Deliberate skipping according to ADR-0006 (`skip`, “übersprungen” (skipped)) remains allowed. Checked by self-test: `check.sh` can be pointed at a temporary stage directory (e.g. variable `CHECK_DIR`); it contains stages with the aborts mentioned; in addition, the real stages 10 and 15 run with a substitute tool in the `PATH` that fails (e.g. `grep` with exit 2), and report red. The architect defines the mechanism (e.g. `set -e`/ERR trap in `common.sh` or an end marker).
- **AK-4:** **Given** the shell scripts of the check chain and the delivery under `scripts/` (without `node_modules`), **when** `scripts/check.sh` runs, **then** a check fails as soon as a script contains one of the following constructs, and states file, line and construct:
  - Bash version 4 and later: `mapfile`, `readarray`, `declare -A`, `local -A`, `declare -n`, `local -n`, `${var,,}`, `${var,}`, `${var^^}`, `${var^}`, `${var@…}`, `;&`, `;;&`, negative array indexes (`${a[-1]}`), `coproc`, `wait -n`, `$EPOCHSECONDS`, `$EPOCHREALTIME`, `|&`, `&>>`.
  - GNU-specific: `xargs -r`, `sed -i` without a directly attached suffix (also `sed -i ''`, which only BSD sed understands, and `--in-place`), `grep -P`, `grep -z`, `find -printf`, `readlink -f`, `date -d`, `stat -c`, `sort -V`, `head -n -N`, `sha256sum`, `timeout`, `tac`.
  - An exception is possible only with the comment `# compat-ignore: <Grund>` (<reason>) in the same line; an empty reason fails. The check exempts its own pattern list. The architect defines whether it becomes a separate stage or extends stage 15.
- **AK-5:** **Given** a self-test with temporary scripts, **when** the check from AK-4 runs, **then** it detects each construct on the list individually and lets permitted notations through (e.g. `while read` loop instead of `mapfile`, `sed -i.bak` as the only form that runs on both systems, `shasum -a 256`).
- **AK-6:** **Given** the developer documentation (README, section on the check chain), **when** someone wants to run the check chain locally on macOS, **then** they find there the prerequisites (preinstalled bash 3.2 is sufficient, required tools), the known deviation of the WebKit simulation on macOS (native select fields 25 px high, touch target tests red there) and the rule on which run is authoritative for push and delivery (see notes). Checked by review.
- **AK-7:** **Given** US-019 has been implemented, **when** the PO runs `scripts/check.sh` on the Mac with the preinstalled shell, **then** all stages run completely, none reports a false green, and the only red results are the known errors of the WebKit simulation on macOS listed by name in the developer documentation (AK-6) (exception list with test names and reason). Manual test by the PO.

## Notes / open questions
- Size S, on the border to M (AK-3). No new dependency; no change to the product code.
- A real run under bash 3.2 is not available in the Linux container. It is a **manual test by the PO** at the next check run on the Mac (AK-7).
- **PO decision (2026-12-12):** What is authoritative for push and delivery is the complete green run under Linux (container or CI) on **exactly the commit** that is delivered. The commit hash is stated with every delivery so that the PO can compare it with the Mac build. After US-019, the Mac run must also complete without a false green; the known WebKit errors on macOS remain as a listed exception (AK-7). ADR-0006 (“WebKit locally before every push”) is made more precise accordingly.
- Note to the architect: ADR-0006 names guards G1–G10; in reality, there are G1–G15.
- **Manual test AK-7 (PO, 2026-12-12):** First Mac run on 4ed5bcb: stage 16 red (the self-test uncovered that the check scripts silently did nothing via the symlink `/var` → `/private/var`; fixed in 3225a8e). Second Mac run on 3225a8e: all stages ran completely, only `50-e2e.sh` red with 21 tests, all from the exception list in the README; unit tests 455/455 green. The test `us-004-header-overflow` (320 px, 120% text) fluctuates on the Mac between de and fr. **AK-7 met.**
- Reference: ADR-0006 (check chain), ADR-0010/ADR-0011 (delivery, fallback from the Mac), quality goal 1 (only what has been checked is delivered).
- **Project closure (PO decision, 2026-12-29):** The Material Compass is not developed any further and remains only the companion repository to the book. The story is not implemented any further; status `zurueckgestellt` (deferred).
