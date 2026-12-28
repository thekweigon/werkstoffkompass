# Playbook: product owner in an AI software team

> English version of [`docs/playbook-product-owner.md`](../playbook-product-owner.md). The German file is the source.

This file is authoritative. A reading version for sharing can be derived from it; changes are made here first.

The PO provides the AI team with three things it does not have itself: **goal, decisions and approvals**. The agents work out everything else. This playbook collects the experience from the first project with this template (60+ stories, three language versions, ML engine planning). It helps both sides: the PO spends less time on rework, the agents guess less and deliver the right thing at the first attempt.

## In short: ten rules

1. **Goal and benefit before solution.** Write *who* needs *what* and *what for*. The team proposes the how.
2. **One briefing, one topic.** Short sentences are enough, e.g. “Without a network, explicitly show ‘Offline’”.
3. **Clarifying questions are work, not a disruption.** Every answered question prevents a silent assumption in the code.
4. **Use recommendations.** The option marked “(Recommended)” comes with a reason; deviate if you know more about the business.
5. **Approval 1 is the cheapest place for corrections.** A wrong plan costs minutes, wrong code costs hours.
6. **Have large stories split.** Size L becomes several deliverable stories (scaffold → core function → evaluation).
7. **Decide the release cut yourself.** What should go in, what explicitly should not, which limitations are documented.
8. **Business checks stay human.** A person checks translations, limits and legal texts; until then they count as beta.
9. **Everything important belongs in a file.** What exists only in the chat is lost at the next change of context.
10. **Never let the team merge by itself.** The merge of the pull request is your Approval 2.

## Roles: who decides what

The PO decides on the *what* and the *whether*. The supervisor steers the *how* and the workflow, the agents deliver.

| Role | Decides | Delivers | Needs from the PO |
|---|---|---|---|
| Product owner | goal, priority, business rules, release scope, Approval 1 and 2 | briefings, answers, acceptance | – |
| Supervisor (main session) | order, delegation, parallel work | progress, questions, final report | clear answers, timely approvals |
| `requirements-analyst` | whether a story is testable | checked stories with AKs (acceptance criteria), proposals for splitting | limits, terms, exceptions |
| `architect` | technology within the NFRs and the tech radar | plan, ADR, check chain | Approval 1, trade-offs when goals conflict |
| Developer agents | implementation details | code with tests | – (work only according to the plan) |
| `tester`, `reviewer` | whether acceptance and review are passed | result per AK, findings | decision on findings without a clear solution |
| `tech-writer`, `release-manager` | form of documentation and release notes | manual, changelog, PR | release scope, known limitations |

For everyone: no agent makes a silent business assumption. If information is missing, a question comes back.

## Writing briefings

A briefing is the input for `/story`. It may be short, but it has to carry the business intent. The analyst turns it into acceptance criteria and asks about what is missing.

**Template**

```text
Goal:        <Who> should be able to <do what> so that <benefit>.
Occasion:    <observation, customer request, metric – with a number, if available>
Must:        <business rules that are not negotiable>
Must not:    <limits: data, security, law, existing behavior>
Success:     <how you can tell that it works – measurable>
Open:        <what you don't know yet yourself>
```

**What works well**

- **Background with numbers.** “The search does not find 3 of 20 material numbers because dots and spaces are placed differently” leads to better questions than “the search should get better”.
- **Name limits explicitly.** “No accounts, no trackers”, “catalog data is never translated”. What is stated as a rule is secured by a test.
- **Sharpen in one sentence.** A second short briefing (“Without a network, explicitly show ‘Offline’”) changes an existing story; it does not need a new one.
- **Fill in “Open” honestly.** Then the team asks targeted questions instead of guessing.

**What creates rework**

- Solutions instead of goals (“Build a button at the top right”) – the team then optimizes the button, not the benefit.
- Several topics in one briefing – they end up in one story that has to be split later.
- Terms without a definition – a glossary entry in `docs/` saves repeated questions.

## Clarifying questions and decisions

Clarifying questions come in a batch (at most four at a time) with answer options. One option is usually marked “(Recommended)” and comes with a reason.

- **Answer briefly and clearly.** A selection or one sentence is enough. The answer is added to the story with the date.
- **Deviate deliberately.** If you decide differently from the recommendation, give the business reason in half a sentence – it is documented and helps later decisions.
- **“Later” is a valid answer.** “No, I'll come back to that” is noted as open; nothing is scheduled.
- **Accept or strike additional AKs.** The analyst often proposes missing cases (error cases, limits, permissions). Keep what matters for the business; strike what does not.
- **Decisions live in files.** Story notes, ADRs, `CLAUDE.md`. An agent next week does not know this conversation.

## Approvals 1 and 2

You approve at two points: before the code (architecture and plan) and before the release (merge of the pull request). Everything in between runs automatically with tests, review and quality gates.

**Approval 1 – architecture and plan** (before any code)

The supervisor shows the solution approach, new ADRs, the task list and new dependencies. Check:

- [ ] Does the approach meet the goal of the story, not just the letter of the AKs?
- [ ] Are new dependencies justified (license, maintenance, costs)?
- [ ] Is a task larger than L? Then ask for a split.
- [ ] Do tasks that change the same files run in parallel? Then have them planned one after the other.
- [ ] Are there waiting points only you can resolve (access, device, external reviewer)? Clarify early.

**Approval 2 – release** (merge of the pull request)

- [ ] All stories in scope are `fertig` (done), test result per AK in the final report.
- [ ] Known limitations are in the release notes, not just in the chat.
- [ ] Nothing is included that was explicitly excluded.
- [ ] Update actions: check pinned versions in `.github/workflows/` for new security releases and renew the SHA if necessary (procedure: README, section “Updating actions”); stage 28 green. The `release-manager` carries out this item.
- [ ] Only then merge. The team never merges by itself and never pushes with `--force`.

## Planning, waves and release cut

- **Waves instead of single stories.** Stories that belong together run as a wave (e.g. “Wave 11: English”). The order is in `docs/plan/ROADMAP.md`.
- **Dependencies first.** Scaffold stories (interface, data model) before function stories. This makes parallel work possible afterwards.
- **State the release scope explicitly.** For example: “One release for US-039 to US-059; US-038 has already been delivered and stays out.”
- **Accept known limitations instead of blocking.** If something deliberately stays open (e.g. translations not yet checked by a person), decide: a warning in the release notes or a blocker.
- **Do not push new ideas into running waves.** Create a story, have it checked, schedule it for a later wave (“Schedule US-060 after the language release”).

## Acceptance: what the PO checks personally

Tests, review and quality gates run automatically. There are five checks they cannot do; these stay with you.

| Check | Why not automatic | How |
|---|---|---|
| Business plausibility of the results | Tests only check what is phrased as an AK | Spot checks with real cases from your everyday work |
| Language and terms | Translations are derived, German is the source | Name native-speaker reviewers; until then, beta |
| Legal texts, licenses, data rights | Liability lies with people | Clarify with an expert before the first release |
| Ease of use | Accessibility is checked, comprehensibility is not | Click through the application once yourself |
| Metrics against the baseline | Thresholds must make business sense | Compare the final report with the NFR targets |

## Typical pitfalls and remedies

These eight points repeatedly cost time in an earlier project, although the code itself was fine.

| Pitfall | Consequence | Remedy |
|---|---|---|
| Decision only in the chat | the next session knows nothing about it | “Record that in the story / in the ADR” |
| Story too large | long implementation, hard to test, conflicts when merging | ask for a split, distribute AKs without gaps |
| Business assumption not stated | the team guesses, the result does not fit | put the rule into the briefing (“Must”, “Must not”) |
| Approval 1 waved through | rebuilding after the code | use the checklist above; if in doubt, “Change” |
| Validation or test data in the training | embellished metrics | explicitly exclude the validation set |
| Waiting points outside the cloud (Mac, device, access) | wave stands still | name them early; have an alternative in the cloud checked |
| Many small “just quickly” changes | the process is bypassed, tests are missing | even small things via `/story` and `/deliver` |
| Secrets in the chat or repo | security incident | only `.env`, example values in `.env.example` |

## Cheat sheet

These phrases cover everyday work; plain language works just as well.

| You want … | Say or type |
|---|---|
| a new requirement | `/story <Briefing>` |
| to have a story implemented | `/deliver US-012` (several: `/deliver US-012 US-013`) |
| to bundle a release | `/release` |
| to sharpen a story | “Change US-012: …” |
| to schedule a story for later | “Schedule US-012 after wave 3” |
| to see the status | “Where do we stand?” |
| an explanation without changes | “How does … work? Don't change anything.” |
| a recommendation | “What do you recommend, and why?” |
| to make a rule permanent | “Add that to the CLAUDE.md” |
| to schedule nothing | “No, I'll come back to that” |

**From your smartphone:** Briefings work as a message in a cloud session or as a GitHub issue with the label `briefing`. The result is always a branch with a pull request; the approvals stay with you.
