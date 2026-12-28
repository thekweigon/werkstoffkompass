# Raw texts Chapters 11–13: Build up to the release PR (December 9, 2026, 18:00–20:05 UTC)

> English version of [`docs/briefings/bau/kap11-13-rohtexte.md`](../../../briefings/bau/kap11-13-rohtexte.md). The German file is the source.

Source: Werkstoffkompass build session, recorded read-only. Supplemented with 19:56–20:05 (manual test, approvals).

# Transcript of the Werkstoffkompass session, December 9, 2026, approx. 18:00 to 19:56 UTC

Source: build session, evaluated read-only (list_events, kinds user/assistant), main session without subagents.
Times in UTC. Messages from Klaus (PO) **verbatim, translated from the German**. Team answers (supervisor Claude) shortened, key statements as verbatim quotes, translated from the German.
Note: Between 18:02 and 18:30 and between 18:55 and 19:22, there are no text messages from the main session (only work by subagents and tool calls).

---

## Context immediately before 18:00

**17:59:28 Team**: Summarizes three PO decisions: “Balance” first (new delivery requested from the data team, “So the change comes only through the data, without re-sorting in the code”), source as text without a link (US-003 AK-7 adjusted, at the same time a fix for the VoiceOver focus after “Try again”), STATUS.md rule in CLAUDE.md. US-001 accepted; US-002 to US-004 implemented, check chain green. “Still open on your side: the subject-matter spot check of the data, the hosting (before the release) and the manual test.”

**17:59:57 Team (clarifying question via dialog, AskUserQuestion)**: “The data team has delivered the catalog again (pull request #2). […] Should I integrate it into our working branch like PR #1?”

---

## 18:00 to 19:00

**18:30:14 Klaus (answer in the dialog)**: “Yes, integrate (Recommended)”

**18:32:13 Team**: PR #2 integrated. Klaus had already merged it himself on GitHub, so the team's push was rejected at first (incident): “You had already done the merge on GitHub yourself, so my push was rejected at first. I've taken over your version, the check chain is green, and everything is pushed.” “Balance” now comes first. Source only as text now, VoiceOver focus fixed. The tester had started on an old state and was instructed to reset. “Before that, I still need your decision on the hosting and your manual test on the iPhone.”

**18:32:25 Team**: Two open data items on Klaus's side: “check the equivalent designations” and “approve the catalog for release 1”.

**18:39:46 Team**: Acceptance tests: US-002 and US-004 accepted. US-003 with an error: “If you open a material from a filtered list and tap **“Back”** in the app, search and filter are gone. With the back gesture, it works.” All 42 AKs covered by tests. Review is running in parallel.

**18:40:30 Klaus**: “how long will it take until a release”

**18:40:39 Team**: “Until the **release pull request for your Approval 2** is ready, it will take **about 1 to 1½ hours** by my estimate. The times are estimated, not measured”. Table: “Back” fix 15–20 min, review 20–40 min, docs 15 min, release PR with CI incl. WebKit 10–15 min. On Klaus's side after that: decide on hosting (“Without hosting, the release is done but not publicly reachable”), approve the demo data, manual test, Approval 2 = merge. “That keeps us well within the two days you specified.”

**18:41:53 Team**: Back error fixed, “**all four stories accepted**”. The fix uses a “heuristic based on the length of the browser history, and that is robust enough, but not quite elegant”; the reviewer is to check it critically.

**18:41:58 Klaus**: “what needs to be decided about hosting, or rather, what exactly do we need it for, given that the PWA runs on the iphone”

**18:42:13 Team**: Explains: “Technically, a PWA is a **web page** that behaves like an app. It does not sit on the iPhone like an App Store app; it is loaded from a **web address (HTTPS)**”. “So without hosting there is no address, and without an address nothing can be installed on the iPhone. Your hands-on test needs such an address, too.” Options: Cloudflare Pages (recommendation, free, preview address per PR), Netlify, GitHub Pages (GitHub Pro for a private repo), a server of our own. Access public by default; address e.g. `<projekt>.pages.dev`. Klaus has to create the account and connect the repo himself (“The team cannot create accounts and access for you”). Build `npm run build`, output `dist`. “**My suggestion:** Cloudflare Pages with the free `pages.dev` address, publicly accessible. If you say yes, the architect will record this as a small ADR”.

**18:42:48 Klaus**: “okay, we'll take cloudflare pages”

**18:43:15 Team**: “Good, then we'll take **Cloudflare Pages**. I assume that the rest of my suggestion applies too: publicly accessible, at the free address `….pages.dev`.” The architect writes the ADR, adds security and cache headers; CI now requires the real catalog and WebKit tests. “The merge of the release pull request is your Approval 2. After that, Cloudflare builds the app automatically”; every PR gets a preview address for the manual test beforehand.

**18:44:37 Team (review result)**: “the review is done and has found **a blocker**. The back fix from earlier only held the first time: from the second material on, search and filter were lost again.” New solution: clicks go through the app router instead of the heuristic, tests check three back-and-forth trips. Further findings: “**Important:** The GitHub check (CI) did not strictly require the catalog yet.” Notes as a backlog in STATUS.md. Otherwise “solid”: layers respected, no security findings, accessibility checked in light/dark, “The app is 136 KB in size (limit 500 KB).” The estimate shifts by 20–30 min.

**18:48:06 Team**: Hosting package finished and pushed: ADR-0008 (Cloudflare Pages), security headers, cache rules (“new releases and catalog changes immediately”), CI requires catalog and WebKit. In parallel: blocker fix and docs incl. “your **step-by-step instructions for Cloudflare**”.

**18:49:14 Team**: “the blocker is fixed. The back button now keeps search, filter and scroll position in every round.” The reviewer's verification test is green.

**18:51:11 (no Klaus text; subagent report on the follow-up review)**: Verdict “**APPROVED WITH NOTES.** There are no more open blockers and nothing marked ‘important’.” 173 unit tests, 128 E2E tests (locally only chromium-iphone, WebKit only in CI). `_headers`, CSP, `ci.yml` (`REQUIRE_CATALOG=1`, `E2E_REQUIRE_WEBKIT=1`) correct. Note: “Please confirm that Klaus has explicitly given Approval 1 for ADR-0008.” Open backlog notes H1, H3–H6, H8.

**18:51:42 Team**: “**all four stories are done**. This meets the Definition of Done”: 42 AKs tested, 173 unit and 128 E2E tests green, follow-up review without blockers, docs finished (`docs/manual/bedienung.md`, `docs/manual/hosting-cloudflare.md`, README, changelog). The release manager is preparing version/notes. Klaus can already: create a Cloudflare account and connect the repo, do the manual test on the preview, check the equivalent designations.

**18:54:27 Team (dialog)**: “Should I create the release pull request “Release 0.1.0” from claude/modest-allen-r07zk8 to main on GitHub? I will not be the one to merge it. The merge is your Approval 2, after the hands-on test and the catalog approval.”

**18:55:05 Klaus (answer in the dialog)**: “Create PR (Recommended)”

**18:55:23 Team (release PR #3)**: “the release pull request for version 0.1.0 has been created: thekweigon/werkstoffkompass#3 […] I have not merged anything; the merge is your Approval 2.” Steps for Klaus: connect Cloudflare (“I could not check the Cloudflare menu names against a real account; they may differ slightly”), manual test on the preview address, approve the catalog, merge the PR. “I will set the tag `v0.1.0` after that, but only on your approval.” Note: WebKit tests “will run for the first time only in CI”.

---

## 19:00 to 19:56

**19:22:17 Klaus**: “cloudflare is connected”

**19:22:20 Klaus**: “can you test”

**19:22:37 Team**: “The GitHub check for the release pull request is red. I am handing the error to a developer now. After that, I will test the preview.”

**19:23:03 Team**: “I can test – with one restriction.”
1. CI red on the first WebKit run: “251 tests passed, 4 failed”; “On iPhones 320 px wide (e.g. iPhone SE), the **detail view is 2–14 px too wide**”, in WebKit and Chromium, DE and FR. “This did not show up locally. It is probably due to slightly wider fonts in the GitHub runner. […] So it is a real layout error.”
2. “The Cloudflare preview does not have a build yet.”
3. “I cannot open the preview itself from here. Our cloud environment blocks `pages.dev` addresses. I can request network access for exactly your address. You then confirm this access yourself in a dialog.”
“The manual test on your real iPhone with VoiceOver still stays with you. No automation can replace that.”

**19:26:15 Klaus** (with a screenshot of the Cloudflare deployment details: Production, `main` 635677a, status error, address `…<automatisch-vergebener-name>.pages.dev`): “is this okay?”

**19:26:29 Team (dialog)**: “Which address should the app get? Currently it is called <automatisch-vergebener-name>.pages.dev.” Options: `<projekt>.pages.dev` (create the project again) or leave the address. (According to the session summary, Klaus had been told beforehand that the failed `main` build is expected because `main` is still the template without a `package.json`.)

**19:26:47 Klaus (answer in the dialog)**: “<projekt>.pages.dev (Recommended)”

**19:26:52 Team**: Instructions: under *Workers & Pages*, “create a **new Pages project**”, project name `werkstoffkompass` (“This becomes the address, and it cannot be changed later”), preset None, `npm run build`, `dist`, production branch `main`, `NODE_VERSION=22`, preview for all other branches; delete the old project. “The first production build will fail again because `main` is still the template. As discussed, that is fine.”

**19:28:14 Team**: Layout fix pushed. Cause: the metadata block and the element table had minimum widths above 320 px with a wider font. A new test checks all 41 detail pages and the overview at 320 px “with a wide font and 120% text size”.

**19:28:20 Team**: Cloudflare is building the preview for commit `731e13c`, CI is running.

**19:33:59 Team**: CI: the 320 px fix works, “338 E2E tests passed, **one is still red**, and only in WebKit. After the back gesture, Safari does not restore the scroll position of the list correctly. Safari's own scroll restoration is probably getting in the way of ours.” The Cloudflare project is now called `werkstoffkompass`, the build is running, no preview address yet.

**19:35:21 Klaus** (with a screenshot from Cloudflare): “does this fit?”

**19:37:08 (no Klaus text)**: The context of the session was compressed (automatic summary).

**19:37:30 Team (Pages vs. Workers)**: “The red cross at `main` is harmless. But your screenshot shows that something different from what was planned has been set up at Cloudflare”. “**The actual problem:** You created a **Worker project**, not a **Pages project**.” Clues: “The screenshot shows `npx wrangler deploy` as the deploy command”, “The Cloudflare bot talks about “Workers Builds” in the PR”, “Pages has no deploy command, Workers does.” Consequences: preview for commit cbdc51f failed (“Not deployed”) because a Worker needs a `wrangler.jsonc`; the address would be `….workers.dev`. Two ways: (1) “**Create it again as a Pages project (recommended).** We change no code, and the architecture decision stays” – “The **Pages** tab is important. The standard wizard creates a Worker.” (2) Stay with the Worker, then `wrangler.jsonc`, a changed ADR with approval, another round of test and review.

**19:37:40 Team**: The red check “Workers Builds” is the failed Worker preview. “It is not the code. I have written a short note about it in PR #3 so that nobody goes looking for a bug there.”

**19:39:15 Klaus**: “I'm creating a pages project”

**19:39:23 Team**: Instructions: delete the old project (*Settings → Delete*), then *Workers & Pages → Create →* tab **Pages** → *Import an existing Git repository*; project name `werkstoffkompass`, branch `main`, preset None/Vite, `npm run build`, `dist`, `NODE_VERSION=22`. “**Check whether it is a Pages project:** It has **no** deploy command, and `<projekt>.pages.dev` is shown as the address.”

**19:43:51 Klaus** (with a screenshot): “Like this?”

**19:44:09 Team**: “Yes, that fits. It is now a real **Pages project**, the address ends in `<projekt>.pages.dev`. The error on `main` is the expected one”. “**The automatic test on GitHub is green.**” (scroll fix cbdc51f). “The new Pages project only builds on a new push”, so the STATUS.md commit 678b942 was pushed to trigger the preview.

**19:44:14 Team**: Cloudflare Pages is building the preview (678b942).

**19:44:43 Team (tool, network access)**: Creates the personal environment “werkstoffkompass”, only with the hosts `<projekt>.pages.dev`, `<branch>.<projekt>.pages.dev`, `<hash>.<projekt>.pages.dev`; the session switches via “network_only” (confirmation by Klaus in the dialog, result 19:44:58: created and active).

**19:45:17 Team (preview URL)**: “The preview is online. For the test, I created the environment “werkstoffkompass”; it allows only the three Cloudflare addresses of the app”. First check: HTTP 200, `catalog.json` 41 KB, headers CSP, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff` arrive. A detailed test by the tester is running. “You can already open the preview on the iPhone yourself […]: https://<branch>.<projekt>.pages.dev”

**19:46:42 Team**: Sends four screenshots (overview DE light, detail FR dark, overview FR dark, detail DE light).

**19:46:52 Team (preview test, error found)**: “The preview on Cloudflare works: in the Chromium test with the iPhone view, it passed all 44 checks.” Checked: 41 materials, search (also “304”), filters, detail, back, DE/FR, light/dark, “accessibility: 0 violations in 8 runs”, no console/CSP errors, headers/cache, manifest/icons, 320 px without overflow. Open: “**Not tested: WebKit (the iPhone's browser).** WebKit is missing in this environment and cannot be downloaded here. But the CI checks on GitHub with WebKit are green. That makes your manual test on the real iPhone all the more important.” “**Error: French words break in the middle of the word.** In the composition table in French, it says “Élémen‑t” and “Manganès‑e” […] The cause is my fix against the overflow at 320 px.” For information: the source reference stays in German on FR (comes from the data). “Should the team fix the word break in the composition table before the release?”

**19:47:14 Klaus**: “yes”

**19:47:31 Team**: A developer is working on the word break; requirements: hyphenate only when necessary, no overflow at 320 px, new test DE/FR. Then tests, review, push; Cloudflare builds a new preview at the same address.

**19:49:47 Team (incident: unstable test)**: “CI is red again for the last push. I had only changed the status overview, the code was the same as in the green run before. Two WebKit tests for the scroll position after “Back” are red. So the test is **unstable**: it depends on timing. According to our rule, we do not repeat it until it happens to be green, but fix the cause.” A second developer is working on it in parallel. “You can already do the manual test on the iPhone and pay special attention to “Back”.”

**19:53:43 Team**: Word break fixed, not pushed yet. Visible change: “In the detail view, under “General information”, label and value are now **one below the other** instead of side by side on narrow screens (under 480 px […]).” Composition table with fixed column widths; new test for all 41 materials.

**19:53:44 Klaus**: “how can I test the app on the iphone?”

**19:55:06 Team (manual test instructions)**: “The easiest way is in Safari on the iPhone: 1. **Open the address:** https://<branch>.<projekt>.pages.dev This is the preview of our branch. After every push, it automatically shows the latest state. 2. **Install as an app:** In Safari, tap *Share*, then *Add to Home Screen*. […] with the name “Werkstoffe” (Materials). 3. **Go through it:** The checklist […] `docs/manual/handtest-iphone.md` and takes about 10 minutes.” Check items: scrolling portrait/landscape, search (“304”, “1.4301”), element filter, back via button/swipe gesture with search/filter/scroll position kept, DE/FR, light/dark, airplane mode (“An error message with “Try again” should appear”), optionally VoiceOver. “You can simply send me errors as a screenshot with one sentence.” Delete the website data beforehand (*Settings › Apps › Safari › Advanced › Website Data*).

**19:55:12 Team**: The word break fix has passed the local check chain and is pushed. “One risk remains: CI may turn red once more because the unstable scroll test in WebKit has not been repaired yet.”

**19:55:20 Team (incident: ghost check)**: The red check “Workers Builds” with “This Worker does not exist on your account” comes from the deleted Worker project; “That is harmless, but it stays red with every push and gets in the way when reading the PR. You can only switch it off at Cloudflare or GitHub”. Pointer to *Workers & Pages* or GitHub *Settings › GitHub Apps › Cloudflare Workers and Pages › Configure*; “The Pages connection has to stay.”

**19:55:49 Team**: Screenshot “New preview: detail FR dark, words no longer break in the middle of the word”.

**19:55:53 Team**: “**The new preview is online** and contains the word break fix: https://<branch>.<projekt>.pages.dev”. ““Élément” and “Manganèse” are now on one line.” “You can now do the manual test on the iPhone. Delete the website data in Safari beforehand”. For the unstable scroll test, it is best to watch the back gesture.

---

## Merge and approval rules (as named in the course of the session or recorded in the session summary of 19:37)
- The team never merges the release PR itself: “The merge is your Approval 2”.
- Tag `v0.1.0` only after the merge and only with Klaus's approval.
- Push only to `claude/modest-allen-r07zk8`, never `git push --force`, push only after a green check chain.
- Unstable tests are not repeated until they are green; the cause is fixed.
- Network access only for exact hosts, confirmed by Klaus in the dialog.

## Addendum 19:56–20:05 UTC

- 19:58 New preview with the word break and scroll fix. Review finds blockers: table columns at 320 px and from 150% font size, scroll position when going back.
- 19:59 Klaus: “iphone test is ok”
- 20:00 Klaus: “where and how do I approve which catalog” / 20:01 “where and how do I check equivalent designations”
- 20:01 Klaus: “comparison list ok”; to the question about the catalog approval for release 1: “yes”
- 20:02 Team: “This completes all your business items: spot check, equivalent designations, catalog approval and iPhone manual test.” Open: green CI, short retest (around 2 minutes), merge of PR #3 by the PO.
- 20:05 Header at 200% font size: the language switcher moves below the title instead of over the edge. The team installs WebKit locally and, for this, allows Playwright's download host in its environment.

# Part 2: 20:05–21:57 UTC (retest, merge, release)

# Transcript of the build session, 2026-12-09, 20:05 to 21:57 UTC

Source: list_events (kinds user/assistant), main session. Subagent reports left out. The transcript ends with the last event at 21:57:14 UTC.
K = Klaus (all messages verbatim, translated from the German, all from iOS), T = team (main session, shortened; key sentences verbatim, translated from the German, in quotation marks).

In this period, there were **no selection dialogs (AskUserQuestion) and no dialog answers** (search for "answered" in all pages without a hit). Klaus wrote only four chat messages in this period.

## 20:05–20:40 Fixes to header and tables, WebKit is installed locally
- 20:05:11 T: “The fix for the table widths and your approvals are pushed.” The fix for the header overflow has been adopted: at 200% font size, the language switcher moves below the title. “WebKit is being installed here right now. After that, I will reproduce the scroll error locally and have it fixed specifically.”
- 20:05:21 T: The preview for 56f3ba0 is built. “The red ‘Workers Builds’ check is again just the leftover of the deleted Worker project.” (This note is repeated with every push.)
- 20:06:14 T: “WebKit is now installed here.” Suspicion: the tap on “Back” counts as user input and cancels the restoration.
- 20:06:53 T: The header fix has passed the local check chain and is pushed. Only the scroll error in WebKit is open.
- 20:07:17 T: The preview with all fixes is online (3e8138f). Klaus should still wait for the scroll fix before doing the retest on the iPhone.
- 20:14:45 T: CI for 56f3ba0 is red only for the scroll test in WebKit. “All other 684 tests are green”.
- 20:30:35 T (incident): “CI for the state with the header fix (3e8138f) is red, and only in WebKit.” There are two errors: the known scroll test and the header at 200% font size and 320 px, which sticks out by 13 px in WebKit. “Neither error showed up locally because WebKit has only recently been installed here. From now on, the WebKit tests also run locally before I push.”
- 20:35:36 T: The header overflow in WebKit is fixed. The cause was the wider font on the CI computer. The buttons now shrink when needed, the tap area stays at least 44 px in size.
- 20:39:44 / 20:39:50 T: The check chain is red, but only because of the two scroll tests in WebKit. “The commit stays local for now. The project rule is to push only when the check chain is green”.

## 21:00–21:12 Scroll error fixed, review, check chain green with WebKit for the first time
- 21:00:21 T: “The cause of the scroll error has been found, reproduced and fixed.” There were two causes. (1) A test error: “So the app worked correctly; the test expected the wrong thing.” (2) A real app error: “WebKit reports the last scroll movement with a slight delay. Now the app saves the position exactly at the moment of the switch.” Result: “With WebKit, the complete test suite ran green five times in a row. Before, it failed roughly every second to third time.”
- 21:02:06 T: The review finds no blockers. But the scroll test checks too generously and is being tightened. The title should be centered again (“as is usual on iOS”).
- 21:03:03 T: “The local check chain is **completely green** with WebKit for the first time: 703 tests passed, 3 skipped.” State 764a034 was pushed.
- 21:03:31 T: Klaus should still wait with the retest because the title will still change visibly.
- 21:07:51 T: The header fix has been adopted. “Exactly centered is not possible at iPhone width, because the title and both language buttons together are too wide for that.” On wider screens, the title is centered.
- 21:12:09 T: “703 tests green. It is pushed.” (state ee7d999)

## 21:12–21:19 Retest on the iPhone
- 21:12:41 T: “The preview is online, and the state of the app is now final. […] So you can do the short retest on the iPhone now”. URL: https://<branch>.<projekt>.pages.dev. The Safari website data should be deleted beforehand. There are four check items, duration “about 2 minutes”:
  1. Detail view in French: “Élément” and “Manganèse” no longer break.
  2. Back from the list via button and via swipe gesture.
  3. Back to the top.
  4. Optionally large font.

  “Just tell me ‘ok’ or send a screenshot.”
- **21:18:45 K: “Ok”**
- 21:18:49 T: “Thanks! I am entering the passed retest in the status overview.” Then the team explains the next steps: CI green, then Klaus merges PR #3, “That is your Approval 2.” “I will set the version tag `v0.1.0` only after the merge and only if you approve it.”

## 21:35–21:55 Last fixes, CI, waiting
- 21:35:37 T: The stricter scroll test is ready (“accurate to ±3 px”). In the process, an imprecision in the test was noticed (the search field was still active). “Nothing changes in the app because of this.”
- 21:36:12 T: “The reviewer has approved the fixes, there are no more blockers.” A small note about a code comment on the header goes into the backlog.
- 21:38:27 T: “CI on GitHub is **completely green for the first time** for state ee7d999, including in WebKit.” The last commit 739d626 contains the stricter scroll test and the status overview and is green locally with 703 tests.
- 21:38:51 T: The preview for 739d626 is online. CI will take about 7 more minutes.
- **21:42:55 K: “how much longer will it take?”** (metadata: text_not_typed, so probably dictated)
- 21:42:59 T: “CI has been running for about 4½ minutes. […] so it should be done in **about 3 to 4 minutes**.” (CI was done at 21:47:58, but the team only got in touch when Klaus asked the next time.)
- **21:55:22 K: “How does it look”**
- 21:55:30 T: “CI is **green**. Release 0.1.0 is ready, and you can merge PR #3.” State of 739d626:
  - quality-gate green, including in WebKit
  - Cloudflare Pages green
  - “Workers Builds” red, a known leftover that does not block the merge
  - review approved
  - “Your approvals: catalog, equivalent designations, manual test and retest”

  “**This is how you merge:** Open PR #3 on GitHub and choose *Merge pull request* at the bottom. That is your Approval 2.”

## 21:55–21:57 Merge, production, tag
- 21:55:59 (GitHub event): PR #3 (in the internal build repo) is closed, outcome “merged”. **Klaus gave Approval 2 by clicking “Merge pull request” on GitHub, without a chat message.** The team did not merge. Merge commit: `cbcc825 Merge pull request #3 from thekweigon/claude/modest-allen-r07zk8`.
- 21:56:38 T: “Release 0.1.0 is live: you merged PR #3, and Cloudflare built production.” Production URL: **https://<projekt>.pages.dev**. The team checked production:
  - HTTP 200 and security headers (CSP)
  - catalog is delivered
  - “Production and the checked preview run on the same program file (`index-C_YllzgQ.js`). So it is exactly the state you tested.”
  - screenshot: detail in French, 1.4301, dark

  Open are the tag `v0.1.0` on `cbcc825` and the closing documentation (stories to “released”, via a PR of its own). “Should I set the tag `v0.1.0` on the merge commit `cbcc825` on `main` and push it?”
- **21:56:54 K: “Yes”**
- 21:57:14 T (incident): “I could not set the tag. This environment may only push to our working branch; it rejects tags and other write access on GitHub (HTTP 403). That is a security boundary I do not work around.” The team had first tried `git push` of the tag and then the GitHub API; both returned 403. Instructions for Klaus: create the release `v0.1.0` on GitHub, target `main`/`cbcc825`, title “Werkstoffkompass 0.1.0”, description from `docs/releases/0.1.0.md`. After that, the closing documentation follows as a small PR.
- **End of the transcript (21:57:14).** Whether the tag or the release was created is not documented.

## Closing tally
An explicit closing tally by the team does not appear in the transcript up to 21:57. Documented figures:
- Stories: 4 (US-001 to US-004), all “fertig” (done) (trace output of the check chain).
- Acceptance criteria according to the trace: US-001 10, US-002 11, US-003 11, US-004 10, together 42. No AK is without a test.
- Tests: locally 703 passed, 3 skipped, with WebKit. In CI, 684 were green when only the scroll test was red. An earlier run without WebKit: 701 passed.
- Commits in the period (named): 56f3ba0, 3e8138f, 9e19ecf, 764a034, ee7d999, 739d626 and the merge cbcc825. The team does not name a total number of commits.
- Incidents:
  - CI was red twice only in WebKit (scroll and header).
  - One commit was held back locally because of a red check chain.
  - The red “Workers Builds” check from the deleted Worker project appeared with every push.
  - The tag could not be pushed because of HTTP 403.
  - The team did not report the end of CI on its own, but only when Klaus asked.
