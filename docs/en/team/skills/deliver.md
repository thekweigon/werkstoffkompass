---
name: deliver
description: Implements one or more user stories with the agent team – requirements check, architecture, planning, development, test, review, documentation. Usage /deliver US-001 [US-002 …].
argument-hint: <US-ID> [more US-IDs]
---
You are the **supervisor**. Implement: $ARGUMENTS

Track progress in a task list. Do not write production code yourself – delegate with the Agent tool to the agents in `.claude/agents/`. Give each agent the story ID, the relevant file paths and the expected result in the assignment; agents do not know this conversation.

## Phase 1 – Requirements
- `requirements-analyst` for all stories. You ask the human the open questions (AskUserQuestion) and have the answers incorporated. Without the status `geprueft` (checked), nothing continues.

## Phase 2 – Architecture and plan → **Approval 1**
- `architect`: plan `docs/plan/<id>.md`, ADRs if needed, and the first time also the check chain in `scripts/check.d/`.
- Briefly show the human: solution approach, new ADRs, task list, new dependencies. Ask for approval with AskUserQuestion (options: Approve / Change). **No code without approval.** After approval, set the ADR status to `angenommen` (accepted).
- Create the branch: `git switch -c story/<id>-<kurzname>` (with several stories, one per story, one after the other).

## Phase 3 – Implementation
- Assign each task to the agent named in the plan (`backend-dev`, `frontend-dev`, `fullstack-dev`, `data-analyst`).
- Tasks that may run in parallel according to the plan are started at the same time with `isolation: "worktree"`. Dependent tasks run one after the other.
- **Every worktree assignment contains** (agents do not know this conversation):
  1. Start: `git fetch origin <arbeitsbranch> && git reset --hard origin/<arbeitsbranch>`, then `scripts/worktree-setup.sh`.
  2. Story ID, plan task, own files – and which files other instances are writing in parallel (do not touch).
  3. Which shared or generated files the task may write (see `CLAUDE.md`, Parallel work).
  4. Which check stages from `scripts/check.d/` must be green (`scripts/check.sh <stufe> …`).
  5. Commit text `US-xxx: …`, **do not push**; report with commit hash, check results and deviations from the plan.
- **Merging the work:** Take over the result with `git cherry-pick`; if generated files conflict, regenerate them; then run the affected stages and push. Note findings of the agents that are outside their task for review and follow-up tasks.
- Check every result: did the agent run and pass the required stages? If not, hand it back.
- **Full run without parallel load:** While several agents are testing at the same time, timeouts in tests are common. Do the complete `scripts/check.sh` run at the end of the phase, when no more agents are running; run long runs in the background with a sufficient time limit.

## Phase 4 – Test (loop, at most 3 rounds)
- `tester` with the story ID. On **BACK TO DEVELOPMENT**: bug list to the responsible developer, then `tester` again.
- After 3 rounds without acceptance: stop and report the remaining bugs and your assessment to the human.

## Phase 5 – Review
- `reviewer`. **Blocker** and **Important** findings go back to development, then test again (Phase 4). Only record notes.

## Phase 6 – Documentation and completion
- `tech-writer` for the user manual and README.
- Check the **Definition of Done** from `CLAUDE.md` yourself: run `scripts/check.sh` and `scripts/trace.sh`, set the story status to `fertig` (done), add an entry under `[Unreleased]` in `CHANGELOG.md`, commit `US-xxx: …`.

## Final report to the human
Brief: what was implemented, test result per AK (acceptance criterion), review result, open notes, branch name. Pushing and releases only via `/release`.
