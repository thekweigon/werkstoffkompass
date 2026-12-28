# Build diary Material Compass

> English version of [`docs/briefings/bautagebuch-werkstoffkompass.md`](../../briefings/bautagebuch-werkstoffkompass.md). The German file is the source.

Source for Part 2 (Chapters 7–14). Every step with date, time, duration, what could be seen, stumbling blocks and quotes from Klaus. Only real experiences; smooth nothing afterward.

## Chapter 7 – Setting up the factory

Decisions (December 9, 2026): merge the template's learnings branch first; work in a cloud session (“Werkstoffkompass mobile app”); Klaus creates everything himself, Claude follows the build session and the repo read-only and keeps the record. Quotes from Klaus in the book: spelling smoothed, content and style unchanged; raw texts stay verbatim.

| No. | Step | Who | Start | Duration | What could be seen | Stumbling blocks | Quote/note |
|---|---|---|---|---|---|---|---|
| A | Merge the template's learnings (pull request `claude/learnings-…` → `main` in software-fabrik, 2 commits, including the PO playbook) | Klaus | December 9, 17:28 CET (PR #1 created) | about 1 minute until the merge (17:29) | pull request with 15 changed files; merge commit on main; playbook now on main | none | Klaus: “A is merged – is everything correct?” (check with the supervisor) |
| B | Create the repo `werkstoffkompass` from the template (“Use this template”, private) | Klaus | December 9, 17:36 CET | a few minutes (incl. clarifying question) | private repo, only branch `main`, one “Initial commit” with all files of the template incl. the playbook | Clarifying question: option “Include all branches”? → leave it off, only `main` needed (tip for Chapter 7). Note: The template arrives as a single commit without the template's history. | |
| C | Start a Claude Code cloud session with the new repo (check the Claude app's access to the repo) | Klaus | December 9, approx. 17:40 CET | | session started (according to Klaus) | none: repo appeared in the selection, selected, no additional access needed (presumably because the Claude app already has access to all repos of the account – not checked) ⟦check whether this is different for readers with restricted app access – “Caution” box in Chapter 7⟧ | |
| D | First conversation with the supervisor | Klaus | December 9, 17:42 CET | answer after about 14 seconds | Klaus's intro (name, language, informal address, role as PO); the team reads the playbook, templates and tech radar by itself and answers with the project status, next step (vision) and six questions (purpose, target group, core, data/licenses, platform/offline, constraints); announces an ADR for mobile technology for Approval 1 | The template's tech radar has no standard for mobile apps (the team recognizes it by itself) | Wording in `bau/kap07-rohtexte.md` |

## Chapter 8 – Writing the vision

Source: build session “Werkstoffkompass mobile app” and working branch `claude/modest-allen-r07zk8`. Wording in `bau/kap08-rohtexte.md`.

| No. | Step | Who | Start | Duration | What could be seen | Stumbling blocks | Quote/note |
|---|---|---|---|---|---|---|---|
| V1 | Language and form of address into the house rules | Klaus → team | December 9, 17:47 CET | answer after about 12 s | new section “Communication with the product owner” in `CLAUDE.md`, commit “Projekt: …” (project) on the working branch, no PR yet | none | “Record language and form of address in the CLAUDE.md.” (remedy for A6) |
| V2 | Briefing for the vision (7 bullet points) | Klaus | 17:55 CET | about 8 min of writing; draft after about 20 s | `docs/vision.md` as a draft | – | Point 7: focus on release 1, but “determining questions” about extensions requested |
| V3 | The team's clarifying questions | Team | 17:56 CET | about 40 s after the briefing | 4 questions: iOS route (PWA recommended), expansion, server (static data recommended), material groups | The team recognizes by itself: Linux cloud without Mac/Xcode → PWA instead of App Store app | – |
| V4 | Klaus's answers | Klaus | 18:02 CET | about 6 min | 2/2 recommendations accepted; catalog narrowed down to steels, stainless steels, aluminum; expansion: all options plus five ideas of his own | – | own extension ideas including voice control, integration with a partner application, measuring devices, AI research |
| V5 | Vision finished, team moves on | Team | 18:02–18:04 CET | vision updated after about 13 s | vision with decisions and “Foreseeable extensions”, “Open points: None”; then, without being asked, features F-01/F-02 and stories US-001–004 as drafts, check by requirements analysis started (→ Chapter 9) | deviations from the book plan (trade name, import, tablet) – see raw texts | – |


## Chapter 9 – The first briefing: from idea to user story

Source: build session “Werkstoffkompass mobile app” and working branch `claude/modest-allen-r07zk8`. Wording in `bau/kap09-rohtexte.md`.

| No. | Step | Who | Start | Duration | What could be seen | Stumbling blocks | Quote/note |
|---|---|---|---|---|---|---|---|
| S1 | Derive features and stories from the vision | Team (unprompted) | December 9, 18:03 CET | about 1 min after the vision answers | F-01 material research, F-02 multilingual support; US-001 to US-004 as drafts (commit 18:03); assignment to requirements analysis (“Do NOT make any business assumptions”) | No separate briefing needed for the stories; `/story` not visibly used | The supervisor points out early the limits of the web app for a later device connection (no Web Bluetooth in Safari) |
| S2 | Requirements analysis | Team (analyst) | 18:03 CET | about 2 ¾ min | AKs in when-then form, separately testable AKs split, edge cases added (“please confirm”), INVEST checked, no splitting necessary (S, M, S–M, S–M); NFR proposals: template NFRs replaced because there is no server/personal data | – | “decided as a wording, not as a business rule. Please check briefly” |
| S3 | Clarifying questions to Klaus | Team → Klaus | 18:06 and 18:08 CET | answers after about 1 ½ min and 45 s | 7 questions in 2 rounds (4 + 3): sorting, search incl. comparative names, notation of content values, element filter, fr variants, beta note, NFRs | – | 7 of 7 recommendations accepted |
| S4 | The supervisor's disclosure | Team | 18:09 CET | – | The supervisor admits having adopted added AKs as confirmed without asking, and discloses the list | line crossed, recognized and disclosed by itself | “That is a business decision that is yours.” |
| S5 | Stories checked | Team | 18:09–18:10 CET | about 7 min from draft to “checked” | 4 stories with 42 AKs, status `geprueft` (checked); NFR-01/04 removed, NFR-03 extended, NFR-05 to NFR-11 new; quality goals filled in; commit 18:09:57; architect starts (ADRs, check chain, plans) | No pull request so far | Next step: Approval 1 incl. hosting question |

Last evaluated event of the build session: December 9, 2026, 18:10:22 CET

## Note December 9, 2026 – Demo data

In the book window, Klaus asked for demo data to be provided to the repo. Finding: After Approval 1, the team had already scheduled the demo data as task T2 (data analysis; 40–50 materials, format according to ADR-0002, only facts from publicly accessible data sheets, no texts of standards, no ShareAlike sources, every URL checked, documentation in `docs/data/katalog-quellen.md`). Klaus's decision: The team does it; Claude (book window) does not intervene, keeps the record and afterward presents a subject-matter spot check for review. For the book: Approval 1 had apparently already been given (ADR-0002 “accepted (Approval 1 by PO, 2026-12-09)”) – the record for Chapter 10 is still outstanding.

## Note December 9, 2026, evening – Demo data delivered

Klaus decided in the build chat: “The data will be provided to you by another AI team” (18:30 CET); the team adjusted the plan (T2 without `catalog.json`, delivery via pull request, the delivering team is responsible for license and sources). In the book window, Klaus asked: “Please deliver the demo data to the werkstoffkompass team asap.” Delivered as pull request #1 (branch `demodaten` → the team's working branch): 41 materials according to ADR-0002, source documentation `docs/data/katalog-quellen.md`. Honest limit: limit values from general expert knowledge, not checked individually against standards (sources could not be accessed from the environment, proxy blocks them); subject-matter spot check by Klaus open. For the book: a case of “data comes from outside” – delivery contract (schema) first, then delivery via pull request.
Checked decisions by Klaus at Approval 1 (according to the repo): ADR 0001–0007 accepted; group order steels, stainless, aluminum; short name “Werkstoffe” (Materials); hosting open until before the release; manual test on the iPhone (about 10 min) before the release.
Addendum: Klaus expected the complete, automatic handover (“I would have expected the delivery team to hand it over automatically, in no time at all.”). The delivery team had at first only created the pull request but had not notified the build team (no automatic connection between sessions; the delivery team was set up as an observer). Handover message to the build team sent afterwards (December 9, 2026). **Lesson for the book (Chapters 11 / 15):** A delivery consists of the result *and* the handover. Define in the delivery contract: format, storage location, check, *who notifies whom and how*.

## Note December 9, 2026 – Transparency without a project management tool

In the book window, Klaus asked about transparency (“how do I see the overview of the features and their implementation or stories”) and whether GitHub is the PM platform. Finding: The status in the story files lags behind (all “checked”, although US-001 is being implemented). Klaus's decision: “I follow all your advice” → assignment to the build team (message from the book window): rule in CLAUDE.md and `docs/plan/STATUS.md` as a continuously maintained overview; no Projects board for now. For Chapter 11: three ways to transparency (ask, status page, overview for others) and GitHub Issues/Projects/Milestones as a possible but secondary view.

## Note December 9, 2026, 18:59 – Feedback and new delivery of the demo data

The build team contacted the data team by message: PR #1 checked (schema v1 valid, all data rules met, 19 elements translated DE/FR) and integrated at Klaus's request. Request for a new delivery after a PO decision: base element first in `composition` (as in the delivery contract `docs/data/katalog-liefervertrag.md`, which had been created in the meantime). Note: The source URL points to the private repo, the app shows the source only as text. New delivery as PR #2 (branched off from the current state, `check.sh 25 26` green), handover by message immediately. For the book: cooperation of two AI teams via delivery contract, pull request and message – the PO decides only on content (order) and merge.
Addendum December 9, 2026: Klaus confirmed the subject-matter spot check (“Spot check fits”); noted in katalog-quellen.md (PR #2), build team notified.
Addendum December 9, 2026, 19:08 CET: Klaus merged PR #2 (into the team's working branch). PR #1 had already been merged at 18:44 (integration at Klaus's request). Data with the base element first and the confirmed spot check are in the working branch. The team has also created STATUS.md and the rule in the CLAUDE.md (18:59). Klaus had the merge checked in the book window (“check whether I did that right”) – material for Chapter 13 and A9 (GitHub as a hurdle).

## Note December 9, 2026, evening – Hosting (Cloudflare)

Release PR #3 (v0.1.0) is available; before the merge: connect hosting (Cloudflare), manual test on the iPhone, check the catalog. When setting up Cloudflare: Klaus finds the user experience a “disaster” (similar to Google Cloud); the team's instructions did not match the current interface (Claude “not up to date”). Stumbling block for Chapters 13/15 – collect the details from the build session with the next record (which steps, how solved, duration).

## Note December 9, 2026, 18:00–20:05 UTC – The road to the release PR (Chapters 11–13)

Raw texts: `beispiel/bau/kap11-13-rohtexte.md`.

- Acceptance finds the back error (US-003); first fix rejected by the review as a blocker, second one clean via the router.
- Hosting: Klaus asks what a PWA needs hosting for; decision for Cloudflare Pages (ADR-0008). Stumbling block: accidentally created a Worker project instead of a Pages project; the team recognizes it by the build command. The ghost check “Workers Builds” stays red.
- Release PR #3 created; the merge remains the PO's Approval 2.
- CI with WebKit and the preview find errors that were not visible locally: overflow at 320 px, word break in the middle of the word in French, unstable scroll test. The team's rule: fix the cause instead of repeating the test.
- PO approvals in short form: “iphone test is ok”, “comparison list ok”, “yes” (catalog). All business items done; only the retest and the merge open.
- For the book (Chapters 12/13): accessibility (200% font size, 320 px) causes most of the rework; preview URL as the PO's tool for the manual test.

## Note December 9, 2026, 22:03 UTC – Release 0.1.0 and the last mile

Approval 2: Klaus merges PR #3 at 21:55 UTC (66 commits, 194 files); release “Werkstoffkompass 0.1.0” with tag `v0.1.0` at 22:03 UTC; quality-gate and Cloudflare Pages green on `main`.

Timeline (UTC, from the commits):

| Time | Event |
|---|---|
| 16:36 | First commit (repo from the template) |
| 16:56 | Vision (draft) |
| 18:51 | Stories US-001 to US-004 “done” (test, review, docs) |
| 18:55 | Release PR #3 created |
| 18:55–21:35 | Set up hosting (Cloudflare Pages), CI with WebKit, preview, manual test, review fixes: 13 fix commits |
| 21:35 | PO retest passed |
| 21:55 | Merge (Approval 2) |
| 22:03 | Release v0.1.0 |

For the book (Klaus's wish, Chapter 13): build to “done” around 2¼ hours, from “done” to the release around 3¼ hours. The last mile was longer than the build. Drivers: hosting only decided and set up after “done”, check on the real browser engine (WebKit) and the real device only from the preview on, accessibility at 320 px and 200% font size. Present it as lead time, not as the PO's effort (Klaus works in parallel).

## Note December 9, 2026 – Testing without an iPhone (Chapter 12)

The team works in a Linux container: no iPhone, no Safari, no Mac. Evidence from the build: WebKit not installed locally, tests in it at first only in CI; first CI run with WebKit red (overflow 2–14 px at 320 px); the proxy initially blocked `pages.dev`, the team enabled three preview hosts; WebKit installed locally later (download host allowed); unstable WebKit scroll test – rule “fix the cause instead of repeating”; errors that only the real preview showed (word break “Élémen-t”). Manual test and retest on the real iPhone by Klaus, with the preview URL and the team's instructions.

## Note December 9, 2026, 20:05–22:03 UTC – What exactly the problem with testing was (Chapters 12/13)

Documented causes (record 20:00–22:00, raw texts in `beispiel/bau/kap11-13-rohtexte.md`):

1. **The target environment was missing from the team's working environment.** Linux container without iPhone, Safari or Mac. Locally, only Chromium ran; WebKit (Safari's engine) was at first only checked by CI. Errors therefore only showed up after the push.
2. **Real engine differences.** Red only in WebKit: header 13 px too wide at 200% font size; scroll position, because WebKit reports it with a delay.
3. **A faulty test.** Team: “So the app worked correctly; the test expected the wrong thing.” Before, the suite failed roughly every second to third time, afterwards it ran green five times in a row.
4. **The team's remedy.** WebKit installed locally afterwards (download host allowed); since then WebKit tests before every push; push only when the check chain is green (one commit stayed local because of this). At 21:03 completely green locally for the first time: 703 tests, 3 skipped.
5. **The real device stays with the PO.** Retest on the iPhone with the preview URL and four check items, Klaus: “Ok”.

Further: The reviewer approves at 21:36; CI completely green for the first time at 21:38. Klaus asks from the iPhone: “how much longer will it take?” and “How does it look” – the team reports the green state only when asked (lesson for Chapter 11: the team should report finished states on its own). Approval 2: Klaus merges on GitHub himself. Production https://<projekt>.pages.dev checked by the team (HTTP 200, security headers, same program file as the tested preview: “So it is exactly the state you tested.”). Tag: Klaus approves with “Yes”; setting it fails at the environment's permission limit (working branch only). Team: “That is a security boundary I do not work around.” Klaus creates the release v0.1.0 on GitHub himself (22:03).

Tally release 1: 4 stories, 42 AKs (all with a test), 703 tests, 66 commits in the release PR.

## Chapter 10 – Approval 1

Source: build session “Werkstoffkompass mobile app” and commits on the working branch. Wording in `bau/kap10-rohtexte.md`. Times in CET.

| No. | Step | Who | Start | Duration | What could be seen | Stumbling blocks | Quote/note |
|---|---|---|---|---|---|---|---|
| F1 | Architect creates ADRs, arc42, check chain, plans | Team (architect) | December 9, 18:10 CET | about 14 min until the commit “zur Freigabe” (for approval) (18:23) | ADR 0001–0007, plans US-001 to US-004 with tasks T1 ff., check chain with ten stages, green locally | WebKit is missing in the container, download blocked – recognized by the architect and recorded as a risk in ADR-0006 | – |
| F2 | Design question | Klaus → team | 18:17 CET | answer after about 10 s | The team names the latest point in time (before the user interface) and asks five questions with a default in case nothing is specified | – | Klaus: “When do you need requirements for the design?” – requirements: free hand, like an iOS app, dark mode yes |
| F3 | Proposal for Approval 1 | Team | 18:24 CET | – | short version in everyday language (solution approach, ADRs, sequence day 1/2, dependencies, two risks, workflow) plus a dialog with four questions and recommendations | process deviation disclosed: one joint release PR instead of a branch per story (the session may only push to its branch) | – |
| F4 | Decisions | Klaus | 18:26 CET | – | approval with an answer of his own; hosting “Decide later” (against the recommendation Cloudflare Pages); manual test yes; name “Werkstoffe” + compass | – | “I approve and will name a source for demo data right away” |
| F5 | Record and start | Team | 18:26–18:30 CET | commit after about 10 s; first code commit 18:30 | ADRs set to “accepted (Approval 1 by PO, 2026-12-09)”; decisions in the plan; frontend developer builds the scaffold; data analyst waits for the source | – | Later: hosting decided before the release (Chapter 13); the WebKit risk occurred (Chapter 12) |

## Note December 9, 2026 – Release 2 briefed

In the book window, Klaus confirmed the scope for release 2 (E128) and asked: “Can you brief the build team on this?” Briefing by message from the book window to the build session: four items for release 2 (offline, standards comparison in the demo catalog, preparation of the subject-matter check of the French, review notes), list “deliberately later”, procedure as for release 1 (stories, clarifying questions, Approval 1 before implementation, STATUS.md) and lessons from release 1 (early manual test, WebKit locally, report “done” on its own, check the release notes before the merge). Klaus decides on the starting time in the build chat.

Addendum December 9, 2026, 23:46 CET: The build team confirms receipt (release 2 briefing and naming rule; Klaus confirmed both in the build chat, the naming rule goes into the CLAUDE.md). The team's next step: derive and check features and stories for release 2, then bundled questions with a recommendation to Klaus. The team's note about the tag is outdated: release and tag v0.1.0 already exist (22:03 UTC).

## Chapter 14 – Release 2 specified (December 9, 2026, evening)

Raw texts: `beispiel/bau/kap14-rohtexte.md`. Times in CET.

| No. | Step | Who | Time | What could be seen | Note |
|---|---|---|---|---|---|
| R1 | Briefing for release 2 from the book window (scope E128) | Klaus via book window | approx. 23:35 | receipt confirmed | – |
| R2 | Specification of release 2 | Team | 23:57 | 3 new features (offline, standards comparison, robustness and maintenance), 13 stories US-005 to US-017, plus one story on the French; order: robustness → offline → standards comparison → approval of the French; preview and iPhone test per story; specification only as a PR after the closing PR #4 | The team explicitly: “You don't have to answer right away, it can wait until tomorrow.” |
| R3 | 8 questions with a recommendation | Team → Klaus | 23:57 | offline catalog update, app update notice, meaning of “standards comparison”, wording “approximation without guarantee”, catalog format stays (AISI, UNS, AA in the delivery contract), release 2 does not wait for the FR check (beta note), scope/order (postpone the standards comparison if it gets tight), small items | Answer format “everything as recommended or only deviations” – learned from release 1 |
| R4 | Decision 1–7 | Klaus | 00:02 | “1–7: I follow the recommendations” | Question 8 open, not blocking |
| R5 | Status | Team | 00:03 | no blocker; PR #4 (closing documentation 0.1.0) ready to merge; ghost check “Workers Builds” has not shown up again | The team's note “you create the tag v0.1.0” is outdated: release and tag have existed since 23:03 |

For the book (Chapter 14): The team implements lessons from release 1 by itself (questions bundled with a recommendation, answer via “as recommended”, early device test, file instead of chat). Chapter 14 remains planning; the build of release 2 runs in the companion repo.
| R6 | Question 8 answered | Klaus | December 9, between 00:03 and 00:38 | according to the team “all questions answered” | wording not in the evaluated excerpt |
| R7 | Architecture and plans for release 2 | Team (architect) | December 10, 00:38 | Approval 1 proposal in everyday language, 7 points with a recommendation: offline via a service worker of its own (no ready-made library), catalog completely or not at all in the device storage, notice instead of unrequested reloading; offline tests using a test server that can be switched off, because the testing tools cannot simulate “no network” in WebKit; manual iPhone test mandatory for US-005 to US-008; test helper only in the test environment; delivery story by story on the working branch with a preview per story and one release PR at the end (intermediate branch not possible because of the permission limit, partial merges would go live immediately); FR approval only after a check by a human; estimate “about 5 to 6 working days plus your manual tests” | “no implementation starts before that” – rule from the briefing followed. For Chapters 12/14: again a limit of the cloud environment (offline cannot be simulated in WebKit) → device test with the PO. The team's estimate in working days stands out (release 1 ran in one evening) – do not comment until actual figures are available |
| R8 | The team's reminder | Team | December 10, 10:00 | confirmed: release and tag v0.1.0 created, ghost check gone; open on Klaus's side: merge PR #4, Approval 1 for release 2 (points 1–7) | The team reports on its own, as agreed |
| R9 | New estimate requested | Klaus via book window | December 10, morning | Klaus considers “5 to 6 working days” “absurdly high measured against the build time” of the large project; request to the team: actual figures from release 1 (build around 1.5 h after Approval 1, last mile around 3¼ h), separation of team time/waiting time for the PO, disclose the meaning of “working day”, quantify risks | For the book (Chapters 14/15): AI estimates apparently follow human standards – the PO demands an estimate based on its own actual figures |
| R10 | Origin of the estimate | Team (architect) | December 10, 00:38 | The architect's report: “Effort about 11–12 agent days, with parallel work about 5–6 working days plus manual tests” | The “working days” are calculated in agent days – a unit following the human pattern (A25) |
| R11 | Approval 1 for release 2 | Klaus | December 10, 10:59 | “Yes, approve” to the question “Do you approve release 2 with points 1 to 7 like this?”; the team enters it in ADR-0009, ADR changes, arc42 and plan | The approval came before the request for a new estimate |
| R12 | Step 1 robustness | Team | December 10, 11:01–11:19 | five developer agents in parallel on US-014 to US-017; at 11:16 “Step 1 is completely implemented and merged, the first four stories are pushed”; review 11:19 “approved, no blockers” | Actual figures: four small stories in around a quarter of an hour – compared with “5–6 working days” for the whole release. The push deliberately waited for the merge of PR #4 |
| R13 | Merge PR #4 | Klaus | December 10, 11:12 | on GitHub, without a chat message; the team notices it through the GitHub notification and brings the working branch up to date; `main` green, production updated; release 2 work not in `main` | Klaus: “Do I have to do anything right now?” – Team: “No, right now you don't have to do anything.” Next step: manual iPhone test with the preview |
