---
id: US-023
titel: Secure the delivery from the Mac
feature: F-05
prioritaet: soll
status: fertig
nfr: [NFR-02, NFR-08]
---

# US-023: Secure the delivery from the Mac

> English version of [`docs/stories/US-023-auslieferung-mac-absichern.md`](../../stories/US-023-auslieferung-mac-absichern.md). The German file is the source.

**As a** PO and operator, **I want** the delivery from the Mac to upload only the build that belongs to the checked-out state, for production only the current `main` from GitHub, and a complete manual that names every step, **so that** an outdated state never goes into production by accident and I can deliver without having to ask.

Reason: When delivering 0.3.0 on 2026-12-28, the build of 0.2.0 was uploaded first. No `npm run build` ran before `scripts/deploy/deploy.sh`, and the script only uploads the existing `dist/`. No damage occurred, production still showed 0.2.0. In addition, the PO's local Git mirror lagged behind GitHub; `main` had to be fetched directly via SSH, and the right clone on the Mac had to be searched for among several.

Reference: US-018 (delivery script, smoke test), US-019 (bash 3.2 on the Mac), US-008 (update notice), ADR-0010 (direct upload, “what has been checked is what is delivered”), quality goal 1, `docs/manual/hosting-cloudflare.md`.

## Terms
- **Build ID:** a small file in `dist/` created by `npm run build` with exactly three entries: full commit hash (40 characters), version from `package.json`, flag “working copy changed while building” (yes/no). It is delivered with the app and can be retrieved behind Cloudflare Access.
- **Matching:** The commit hash of the build ID equals `git rev-parse HEAD`. The version alone is not enough, because several commits carry the same version.
- **Changed:** `git status --porcelain` is not empty (modified, staged and new, non-ignored files).
- **`main` from GitHub:** the branch `main` of the repository on GitHub, freshly fetched directly from there, regardless of where the clone's `origin` points (e.g. to a mirror).
- **Production / preview:** as in US-018 (`DEPLOY_BRANCH=main` or any other value).

## Types of evidence
Each acceptance criterion states at the end how it is proven:
- **[Check chain]**: automatically in `scripts/check.sh` (stage 29 or self-tests under `scripts/deploy/`, stage 30 for the precache). Test names `US-023/AK-n`. The tests of `deploy.sh` use a Wrangler stand-in and temporary Git repositories, never the state of the real working copy and never the network.
- **[Manual test PO]**: on the Mac or iPhone; result with date in the pull request and in `docs/plan/STATUS.md`.
- **[First Actions run]**: can only be proven once GitHub Actions are used again; does not block the story.

## Acceptance criteria
- **AK-1:** **Given** a build ID with a commit other than `HEAD`, **when** `scripts/deploy/deploy.sh` runs, **then** it ends with exit code ≠ 0 before any call of Wrangler; the German message names the commit of the build, the checked-out commit (at least 7 characters each) and the command `npm run build`. This also applies if both commits carry the same version. There is no way to skip the check, and the script never builds itself. [Check chain]
- **AK-2:** **Given** a `dist/` without a build ID, with an unreadable or incomplete build ID (e.g. a build from before this story), **when** `deploy.sh` runs, **then** it ends with exit code ≠ 0 before any call of Wrangler and names `npm run build`. [Check chain]
- **AK-3:** **Given** a matching build ID, an unchanged working copy and, for production, a fulfilled AK-13, **when** `deploy.sh` runs, **then** it uploads, passes the checked commit to Wrangler as `--commit-hash` (also without `GITHUB_SHA`) and states commit, version and target (production or preview with branch name) before the upload. [Check chain]
- **AK-4:** **Given** a working copy that is changed at delivery **or** a build ID with “changed while building”, **when** `deploy.sh` runs for production, **then** it aborts before any call of Wrangler and states what applies, and at delivery the number of affected files; **when** it runs for a preview, **then** it warns with the same details and uploads. [Check chain: one case each for a modified and a new file, for “changed while building” with a working copy that is clean in the meantime, for production and preview]
- **AK-5:** **Given** the delivery via GitHub Actions (US-018), **when** the job `deploy` delivers the artifact `dist` of the same run, **then** the artifact carries the build ID with `GITHUB_SHA` and “not changed”, and the checks pass without an additional workflow step and without additional access. [Check chain: test of `deploy.sh` with `GITHUB_ACTIONS`, `GITHUB_SHA`, `GITHUB_OUTPUT` and stand-in; First Actions run]
- **AK-6:** **Given** the manual `docs/manual/auslieferung-mac.md`, **when** the check chain checks it, **then** it contains, in this order, one section each with command and expected result on: choosing the right clone and checking its origin (`git remote -v`), fetching `main` via SSH directly from GitHub, comparing the commit with the release tag, `npm ci` (project and `scripts/deploy`), `npm run build`, setting the Cloudflare variables so that the key does not end up in the shell history, running `deploy.sh`, checking the result (uploaded files, address, update notice on the iPhone); it contains neither a key nor an account ID. [Check chain: document check with one positive and one negative example each]
- **AK-7:** **Given** the manual, **when** the PO follows it at the next delivery in the Mac's default shell (zsh), **then** he reaches the checked result without asking and without a command that is not named, and the key is not in the history afterwards. [Manual test PO]
- **AK-8:** **Given** a working copy without Git (e.g. an unpacked ZIP) or without `git` installed, **when** `npm run build` runs, **then** the build succeeds with a build ID without a commit; **when** `deploy.sh` runs there, **then** it aborts before any call of Wrangler and names the missing Git repository as the reason. [Check chain]
- **AK-9:** **Given** two commits that differ only in files outside the app (e.g. `docs/`), **when** both are built, **then** the version identifier in `dist/sw.js` is the same (no update notice solely because of the build ID, US-008); the build ID is not in the precache and contains no timestamp, so that the same commit yields the same ID. [Check chain: unit test precache and ID]
- **AK-10:** **Given** the delivered build ID, **when** its content is checked, **then** it contains only the three entries from “Terms”: no file names, paths, branch, computer or person names. [Check chain]
- **AK-11:** **Given** the preinstalled bash 3.2 of macOS, **when** `deploy.sh` runs the checks from AK-1 to AK-4, AK-8 and AK-13, **then** it behaves as under Linux; an error of a check command never leads to the check counting as passed. [Check chain: self-test with a failing `git`; Manual test PO: first delivery from the Mac]
- **AK-12:** **Given** `docs/manual/hosting-cloudflare.md` as well as the release notes and manual test of the next release, **when** they are read, **then** they refer to the manual, and the statement “As soon as the release pull request has been merged into `main`, Cloudflare automatically rebuilds” has been replaced by today's route. [Check chain: reference and removed statement in `hosting-cloudflare.md`; review for release notes and manual test]
- **AK-13:** **Given** a production delivery outside GitHub Actions, **when** `deploy.sh` runs, **then** before any call of Wrangler it freshly fetches `main` from GitHub and uploads only if `HEAD` corresponds exactly to this commit. If `HEAD` differs (older, newer or another state), it aborts and names both commits. If fetching fails (no network, no access, branch missing), it aborts with a German message saying that `main` could not be fetched from GitHub; a previously fetched state never counts as a substitute. For a preview the check is omitted. A release tag is not required. [Check chain: temporary repositories with a local bare remote, without network; cases equal, older, newer, outdated `origin` mirror, fetching fails, preview; Manual test PO: first delivery from the Mac via SSH]

## Notes

### PO decisions (2026-12-28)
1. If the build does not match the commit, `deploy.sh` aborts; there is no emergency exit, and the script never builds itself (ADR-0010).
2. Changed working copy: production aborts, preview warns and uploads.
3. Outdated clone: production only if `HEAD` corresponds to the freshly fetched `main` from GitHub; no release tag as a condition.
4. The build ID is a small file in `dist/`, retrievable behind Cloudflare Access, with only hash, version and the flag “changed”.
5. AK-7 to AK-12 confirmed. Evidence of type [First Actions run] does not block the story.

### Findings and scope limits
- **Check chain before delivery (not part of this story):** No check chain runs on the Mac before delivery. ADR-0010 (emergency path), ADR-0011 (R1) and US-018/AK-17 require a locally green `scripts/check.sh`; according to the README, known WebKit tests are red on the Mac. This story only checks which state is delivered.
- **GitHub Actions:** AK-13 does not apply there, because the job checks out the state from GitHub itself and has no access for fetching later (`persist-credentials: false`). Re-running an older run (US-018/AK-17) remains possible.
- **Source for AK-13:** the repository that is delivered from, directly on GitHub via SSH (not a local mirror). The address exists only as the setting `DEPLOY_MAIN_URL` on the Mac, in code, tests and documentation only as a placeholder (ADR-0013). An address that can be switched for tests must not appear in the manual as a bypass.
- **Smoke test:** Without a service token (US-021), `smoke.sh` does not get through Cloudflare Access; the manual therefore checks the result by hand.
- **Update notice:** It only appears if app files have changed (US-008). The manual has to say so.
- **Sign-in at Cloudflare:** `deploy.sh` requires token and account ID; the emergency path in US-018/AK-17 and ADR-0010 names `wrangler login`. The manual describes only the route via `deploy.sh`.
- **Overlap with US-018/AK-16:** `hosting-cloudflare.md` still describes the Git integration. US-023 only corrects the wrong statement and links (AK-12); the rewrite stays with US-018.
- **Existing tests:** The `deploy.sh` tests from US-018 will in future need a build ID and test repositories.
- **INVEST:** Can be delivered independently (builds on the existing state of US-018); negotiable (file name and format of the ID open); valuable (prevents outdated delivery); estimable; **size M**, no split; testable except AK-7 (manual test).
- AK-7 is only recorded by `scripts/trace.sh` if a test names it; for manual-test AKs this is still unresolved (`docs/plan/STATUS.md`).
- **Approval 1 (PO, 2026-12-28):** Plan `docs/plan/US-023.md` and ADR-0013 accepted. Emergency path in US-018/AK-17 (3) switched to `deploy.sh` according to the new manual. US-023 becomes `fertig` (done) only after the manual test of the manual (AK-7).
- **State 2026-12-28:** implemented; acceptance round 2 passed, review `docs/review/US-023-review.md` without open blockers. Status remains `in-arbeit` until the manual test of the manual (AK-7) by the PO.
- **Project closure (PO decision, 2026-12-29):** Nothing is delivered any more, so the manual test of the manual (AK-7) is dropped. AK-7 is only backed by the partial evidence in the check chain. Status `fertig`, contained in closure release 0.3.1 (not delivered; production remains frozen on 0.3.0).
