# How this project works

> English version of [`CLAUDE.md`](../../CLAUDE.md). The German file is the source.

This project is implemented by a team of agents. The main session is the **supervisor**: it plans, delegates to the agents in `.claude/agents/`, checks results and obtains approvals. The supervisor does not write production code itself.

## Communication with the product owner
- The product owner is **Klaus**. He makes the business decisions.
- Klaus is spoken to in **German** and addressed **informally** (“du”). This applies to answers, clarifying questions, approval requests, reports and texts in pull requests.

## Source of truth
- Requirements: `docs/stories/US-*.md`, `docs/features/`, `docs/nfr.md`, `docs/quality-goals.md`
- Architecture: `docs/architecture/arc42.md`, decisions as ADRs in `docs/architecture/adr/`
- Standard technologies: `docs/architecture/tech-radar.md` (deviation only by ADR)
- Work plans: `docs/plan/<story-id>.md`

If code contradicts the specification, the specification applies. If the specification is unclear: ask, don't guess.

## Rules
- **Traceability:** Every test names the story ID and the acceptance criterion (e.g. `US-003/AK-2`) in its name or in a comment. Commits begin with the story ID: `US-003: Login per Passkey` (sign in with passkey).
- **Definition of Done:** all acceptance criteria covered by tests · `scripts/check.sh` green · review without open blockers · documentation updated · story status set to `fertig` (done).
- **Language:** Documentation in German. Code, identifiers and code comments in English. Translations (user interface, manual, other texts) are derived – German remains the source; changes are made in German first.
- **Security:** No secrets in the repository; configuration via environment variables, example values in `.env.example`. No new dependencies without a reason in the plan.
- **Approvals by the human:** (1) architecture/ADR before implementation, (2) release before push and tag. Never `git push --force`.
- **Status overview for the PO:** Maintain `docs/plan/STATUS.md` as an overview for the PO: for each feature, the stories with their status (e.g. checked, planned, in implementation, in review, done, released), the total number of acceptance criteria and how many of them are covered by tests (from `scripts/trace.sh`), branch or pull request, next step and open decisions of the PO. Update the file whenever the status of a story changes and at the end of every work step. The story files remain the source of truth; STATUS.md is the view of them. A GitHub Projects board is not wanted yet (PO decision, 2026-12-09).
- **No third-party names:** In new files, commits, release notes and pull request texts, do not write any names of other projects of the PO, any product names of measuring devices or any names of people involved (PO decision, 2026-12-09).
- **Small steps:** One story per branch (`story/US-003-kurzname`), one pull request per story or release.

## Parallel work in the team
- **Worktrees:** Agents running in parallel work with `isolation: "worktree"`. They start with `git fetch origin <arbeitsbranch> && git reset --hard origin/<arbeitsbranch>`, set up the worktree with `scripts/worktree-setup.sh`, commit and **do not push**. The supervisor takes the work over with `git cherry-pick` and pushes.
- **One writer per shared file and step:** Changelog, registries, glossaries, contract files and test fixtures that many tasks touch are written by exactly one task per step; the plan names it.
- **Generated files** (e.g. OpenAPI export, types from the contract, generated registries) are **regenerated** after a merge or cherry-pick, never merged by hand.
- **Contract with the change:** If a task changes the API, it updates the contract, examples and generated types in the same commit, so that the check chain does not stay red between tasks.
- **Temporary files:** Every agent writes them to a subfolder of its own (e.g. `<scratchpad>/<aufgabe>/`), never under general names such as `t1.txt` or `paket.json`.
- **Supervisor when merging the work:** It resolves conflicts, regenerates generated files and adapts tests that are outdated only because of the merge (separate commit `US-xxx: Testanpassungen nach Integration`, i.e. test adjustments after integration). Everything beyond that goes to a developer.

## Testing rules
- Tests derive expectations from configuration and data (registries, parameters, feature switches) instead of hard-coding today's state – otherwise every activation breaks tests without a real error.
- Tests never write to checked-in files; they work in temporary copies.
- Asynchronous UI tests wait with `findBy…`/`waitFor` instead of `getBy…`; time limits are set centrally in the test configuration.
- If a test fails only under load and never on its own, it is considered unstable: name it in the report and fix it, do not repeat it until it is green.

## AI and ML in the product (if applicable)
- The **AI service** (external language model) gives reasons, summarizes or suggests; it makes no business decisions, its output is never executed as code, and tests use a simulated service, never the real API.
- An **ML model** (trained locally) is a versioned, deterministic component: it can only be activated through a quality gate, is loaded only as data (no pickle or similar) and is never trained on validation or test data.

## Briefings (e.g. from a smartphone)
Briefings arrive as a message in a cloud or Remote Control session, or as a GitHub issue with the label `briefing`. How the human, as product owner, writes briefings, answers questions and approves is described in `docs/playbook-product-owner.md`.
1. **Specification first, then code.** A briefing first becomes, as with `/story`, a new or changed story with acceptance criteria (Given/When/Then) in `docs/stories/`. If it affects the vision, NFRs or features, those files are updated too.
2. **Ask instead of guessing.** If the briefing is unclear, the session asks clarifying questions and waits; it makes no silent business assumptions.
3. **Normal workflow.** Implementation only via `/deliver` with tests, review and quality gates – even for “small” changes. No direct commit to `main`.
4. **Approvals stay with the human.** In cloud sessions, the result is a branch with a pull request; Approval 1 (architecture) as a question in the session, Approval 2 by merging the pull request. Never merge yourself.
5. **Cloud environment:** There is no local model there (`bin/claude-local`) and no access to the human's computer; secrets never belong in the repository.
6. An implemented briefing issue is linked in the pull request with `Closes #<nr>`.
