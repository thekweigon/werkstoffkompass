# Quality goals (ISO/IEC 25010)

> English version of [`docs/quality-goals.md`](../quality-goals.md). The German file is the source.

The **top 3** steer architecture decisions; thresholds are checked in CI.

| Rank | Quality characteristic | Goal | Threshold / gate |
|---|---|---|---|
| 1 | Functional suitability | All acceptance criteria tested automatically | `trace.sh`: 0 stories without tests |
| 2 | Maintainability | Understandable, modular code | Test coverage ≥ 80%, linter without errors |
| 3 | Security | No known vulnerabilities | Dependency scan without high/critical |
| – | Usability | Can be operated wearing gloves, accessible | NFR-03, NFR-07: touch targets ≥ 44 × 44 CSS pixels |
| – | Reliability | Catalog errors are handled in an understandable way | NFR-10: error message after at most 10 s (without a saved version) |
| – | Reliability (from release 2) | The app can be used without a network, a failed update never makes the saved version worse | NFR-12: offline start ≤ 3 s; NFR-13: all or nothing; NFR-14: runtime check like the check chain |
| – | Efficiency | Fast loading and responding on the iPhone | NFR-05: list in ≤ 3 s (simulated 4G), ≤ 500 KB; NFR-06: search ≤ 100 ms |
| – | Portability | iOS Safari, home screen app and browser | NFR-08: current and previous major version, viewport 320–430 px |

PO decision (2026-12-09): thresholds adopted from the NFR proposals.

## Ways-of-working gates (lessons from release 1, per story from release 2)

These gates apply in addition to the Definition of Done in `CLAUDE.md`. PO decision (2026-12-09): adopted.

| Gate | Rule | Evidence |
|---|---|---|
| Early preview | Every story branch with a change to the user interface or the delivery has a branch preview (Cloudflare Pages, ADR-0008); smoke test there before the review begins | preview address in the plan and in `docs/plan/STATUS.md` |
| Early manual test on the iPhone | Every story with a visible change is checked on a real iPhone (Safari and home screen app), not only at the end of the release; the points are in the notes of the story and in `docs/manual/handtest-iphone.md` | manual test result per story in the plan; mandatory for offline stories because service workers can be verified only to a limited extent in WebKit tests |
| WebKit before every push | `scripts/check.sh` runs locally before every push including WebKit E2E (`E2E_REQUIRE_WEBKIT=1`), not only in CI | the report of the task names the local WebKit run |
| Release notes before the merge | The release notes are compared with the stories before the merge of the release pull request (scope, known limitations, status of French, catalog version) | check item in the release checklist |

