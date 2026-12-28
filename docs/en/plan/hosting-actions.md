# Plan: Delivery to Cloudflare Pages via GitHub Actions (proposal)

> English version of [`docs/plan/hosting-actions.md`](../../plan/hosting-actions.md). The German file is the source.

- **Status:** Approval 1 PO on 2026-12-10 (ADR-0010 accepted). Decisions: fallback B2 if B1 fails; previews only with a green check chain; trigger `push` on all branches instead of `pull_request`. **Deviating from the plan:** Implementation on the working branch `claude/modest-allen-r07zk8` together with Release 2, no separate branch `story/US-018-…` (supervisor's recommendation, accepted by the PO). Production is therefore switched over with the Release 2 PR.
- **ADRs:** ADR-0010 (new, proposed), ADR-0008 (section “Decision” is superseded), ADR-0006 (stages 28, 29, 60), ADR-0009 (`_headers`, `sw.js`)
- **Story:** new **US-018** “Delivery without the GitHub app” (feature F-05), created in T0. Reason: Tests and commits need a story ID with acceptance criteria (CLAUDE.md, traceability); US-017 has been accepted and does not cover delivery.
- **Size:** S–M, about 2.75 agent days plus 30–45 minutes for the PO. No split needed.
- **Branch and PR:** Implementation on the working branch `claude/modest-allen-r07zk8` together with Release 2 (PO decision at Approval 1, 2026-12-10). Proof of B1 is provided via a preview of the working branch; production is switched over with the Release 2 PR to `main`. (Original proposal: separate branch `story/US-018-…` from `main` – rejected.)

## Affected building blocks
CI workflow (`.github/workflows/ci.yml`), new delivery tool `scripts/deploy/`, check chain (stage 28 extended, stage 29 new, stage 60 extended), operations docs (`docs/manual/hosting-cloudflare.md`, README, changelog), architecture (ADR-0008/0010, arc42 section 7, tech radar). No production code of the app (`src/`, `public/`) changes.

## Interfaces and definitions

### Workflow `.github/workflows/ci.yml` (skeleton, binding in structure, not in wording)
```yaml
name: CI
on:
  push:
    branches: ['**']          # all branches, no tags
  workflow_dispatch:
    inputs:
      create_project:         # only for option B2/B3 (ADR-0010), default false
        type: boolean
        default: false
permissions:
  contents: read
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}
env:
  REQUIRE_CATALOG: '1'
  E2E_REQUIRE_WEBKIT: '1'
jobs:
  quality-gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<sha> # vX.Y.Z   (persist-credentials: false)
      - uses: actions/setup-node@<sha> # vX.Y.Z (node-version-file: .nvmrc)
      - npm ci · playwright install chromium webkit · scripts/check.sh · scripts/trace.sh   (as today)
      - uses: actions/upload-artifact@<sha> # vX.Y.Z  (name: dist, path: dist, retention-days: 14, if-no-files-found: error)
  deploy:
    needs: quality-gate
    if: github.repository == 'thekweigon/werkstoffkompass' && (github.event_name == 'push' || github.event_name == 'workflow_dispatch')
    runs-on: ubuntu-latest
    steps:
      - checkout (persist-credentials: false) · setup-node (.nvmrc)
      - run: npm ci --prefix scripts/deploy
      - uses: actions/download-artifact@<sha> # vX.Y.Z  (name: dist, path: dist)
      - name: Deploy
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          DEPLOY_BRANCH: ${{ github.ref_name }}
          CREATE_PROJECT: ${{ inputs.create_project }}
        run: scripts/deploy/deploy.sh      # no ${{ }} inside run blocks
      - run: scripts/deploy/smoke.sh       # reads URL from the previous step output (env), never from ${{ }} in the script text
```

### `scripts/deploy/` (new)
| File | Content |
|---|---|
| `package.json` | `"private": true`, no `scripts`, `"dependencies": { "wrangler": "<exact version>" }` (as of 2026-12-10: `4.173.1`), `"engines": { "node": ">=22" }` |
| `package-lock.json` | **regenerate** with `npm install --prefix scripts/deploy` – never merge by hand |
| `deploy.sh` | Inputs only via the environment: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DEPLOY_BRANCH`, `CREATE_PROJECT`, optionally `PAGES_PROJECT` (default `werkstoffkompass`) and `PAGES_EXPECTED_SUBDOMAIN` (default `<projekt>.pages.dev`). Procedure: (1) secrets missing → abort with a clear message; (2) `CREATE_PROJECT=true` → `wrangler pages project create "$PAGES_PROJECT" --production-branch main`, only if the project does not exist; (3) read the project's subdomain via `wrangler pages project list`; with `DEPLOY_BRANCH=main` abort if ≠ `PAGES_EXPECTED_SUBDOMAIN`; for a preview only a warning; (4) `wrangler pages deploy dist --project-name "$PAGES_PROJECT" --branch "$DEPLOY_BRANCH" --commit-hash "$GITHUB_SHA" --commit-dirty=true`; (5) read the addresses from the output, write them to `$GITHUB_OUTPUT` (`url`, `alias_url`) and `$GITHUB_STEP_SUMMARY`. `WRANGLER_SEND_METRICS=false`. Wrangler from `scripts/deploy/node_modules/.bin`, never `npx` without a lockfile. |
| `deploy-lib.mjs` | pure functions, called by `deploy.sh` via `node`: `parseDeployOutput(text): { url: string, aliasUrl: string \| null }` (first `https://…pages.dev` address or alias line; throws if there is no address), `parseProjectSubdomain(listOutput, project): string \| null`, `isProduction(branch): boolean` (`branch === 'main'`) |
| `deploy-lib.test.mjs` | Self-test with recorded sample outputs (test names `US-018/AK-n`) |
| `smoke.sh` | `smoke.sh <url>`: via `curl -fsSI` with retries (edge distribution, at most 6 × 10 s): `/` 200, `Content-Security-Policy` starts with the meta CSP from `vite.config.ts` (same extraction as stage 40) and contains `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`; if `dist/sw.js` exists: `/sw.js` 200 with `Cache-Control` containing `no-cache`; `/data/catalog.json` 200. Exit ≠ 0 on any deviation. |
| `verify-action-pins.mjs` | (T2) online: for every `uses: owner/repo@<sha> # vX.Y.Z`, check via `git ls-remote https://github.com/owner/repo 'refs/tags/vX.Y.Z' 'refs/tags/vX.Y.Z^{}'` that `<sha>` is the commit of the tag (for annotated tags the `^{}` line). Not part of `check.sh` (network); run it at every update and before every release. |

### Check chain
- **Stage 28 (extended, T2)** – `scripts/check.d/lib/workflow-check.mjs`, additional rules with file and line:
  - W1 (existing): `uses:` pinned to a 40-hex SHA.
  - W2: external action without a version comment `# vX.Y.Z` → error.
  - W3: `pull_request_target` or `workflow_run` as a trigger → error.
  - W4: no `permissions:` at workflow level, or `: write` anywhere → error.
  - W5: `secrets.` in a job without `needs: quality-gate` → error.
  - W6: `${{` inside a `run:` block (single-line or block scalar `|`/`>` up to the next line with the same or smaller indentation) → error; pass values via `env:`.
  - Line-based, without a YAML dependency, as before. Self-test `workflow-check.test.mjs` with one positive and one negative example per rule.
- **Stage 29 `29-deploy.sh` (new, T1)** – offline: `node --test scripts/deploy/deploy-lib.test.mjs`; `package.json` in `scripts/deploy/` has `wrangler` with an exact version (no `^`/`~`) and a `package-lock.json` is present; `deploy.sh` and `smoke.sh` are executable.
- **Stage 60 (extended, T1)** – additionally `npm audit --prefix scripts/deploy --audit-level=high` as soon as `scripts/deploy/package-lock.json` exists.
- The total runtime changes by a few seconds.

### New dependencies
| Dependency | Where | Reason |
|---|---|---|
| `wrangler` (exact, own lockfile) | only `scripts/deploy/`, only job `deploy` | Direct Upload to Pages is not possible without the vendor CLI or a custom API client; lockfile with integrity hashes, `npm audit` in stage 60; not a runtime or build dependency of the app (ADR-0010, option C4) |
| `actions/upload-artifact`, `actions/download-artifact` (by SHA) | Workflow | carry the checked `dist/` unchanged into the delivery job without running the development supply chain there; same publisher as `checkout`/`setup-node` |

No Cloudflare action (`cloudflare/wrangler-action`), see ADR-0010 option C1.

## Proposed acceptance criteria for US-018 (for T0, wording by `requirements-analyst`)
- **AK-1:** Given a push to `main` with a green check chain, when the workflow runs, then the tested `dist/` is available as a production deployment at `https://<projekt>.pages.dev` with the commit hash of the push, and the smoke test is green.
- **AK-2:** Given a push to another branch with a green check chain, then a preview is created, its address is in the job summary, and production remains unchanged.
- **AK-3:** Given a red check chain, then nothing is delivered.
- **AK-4:** Given a run in another repository (fork) or an event other than push/manual start, then the delivery job does not run.
- **AK-5:** Given a workflow file with write permission, `pull_request_target`, a secret outside a job with `needs: quality-gate`, `${{ … }}` in the `run:` block or an external action without a version comment, then stage 28 fails with file and line.
- **AK-6:** Given a delivered address, then the smoke test checks the CSP header (matching the meta CSP), `X-Frame-Options`, `nosniff`, `sw.js` with `no-cache` (if present) and the catalog; any deviation turns the run red.
- **AK-7:** Given a project whose subdomain is not `<projekt>.pages.dev`, when a delivery to `main` is to take place, then the delivery aborts before the upload with a notice.

## Tasks

### T0 – Story US-018 · `requirements-analyst` · first
- **Files:** `docs/stories/US-018-auslieferung-actions.md` (new), `docs/features/F-05-robustheit-und-pflege.md` (add the story).
- AKs according to the proposal above; status `geplant` (planned). Effort 0.25 days.

### T1 – Workflow and delivery tool · `fullstack-dev` · after T0, parallel to T2
- **Files:** `.github/workflows/ci.yml`, `scripts/deploy/package.json` (new), `scripts/deploy/package-lock.json` (generate), `scripts/deploy/deploy.sh` (new), `scripts/deploy/deploy-lib.mjs` (new), `scripts/deploy/deploy-lib.test.mjs` (new), `scripts/deploy/smoke.sh` (new), `scripts/check.d/29-deploy.sh` (new), `scripts/check.d/60-audit.sh`.
- Determine the SHAs for `upload-artifact`/`download-artifact` via `git ls-remote` (procedure in ADR-0010, section 5), set the version comment; keep `checkout`/`setup-node` and add `persist-credentials: false`.
- Follow rules W2–W6 (T2) while writing, even before T2 is integrated.
- No secret, no account ID, no key in files or examples; placeholders only in the docs.
- **Green:** `scripts/check.sh 10 28 29 60` and a full run. Real delivery is possible only in T4 (secrets).
- Effort 1 day.

### T2 – Workflow guards and pin check · `tester` · after T0, parallel to T1
- **Files:** `scripts/check.d/lib/workflow-check.mjs`, `scripts/check.d/lib/workflow-check.test.mjs`, `scripts/check.d/28-workflows.sh` (only comment/message), `scripts/deploy/verify-action-pins.mjs` (new).
- Rules W2–W6 as above, test names `US-018/AK-5`; existing tests `US-017/AK-1`, `AK-5` stay green.
- Runs today against the old `ci.yml`: W4/W5/W6 are met there; W2 is met (both actions have a version comment). Check that the old and the new `ci.yml` (after T1) pass.
- **Green:** `scripts/check.sh 28`; `node scripts/deploy/verify-action-pins.mjs` against the current `ci.yml` (with network).
- Effort 0.5 days.

### T3 – Integration, commissioning and proof · supervisor with PO · after T1, T2 and PO steps 1–3
1. Bring T1 and T2 onto `story/US-018-auslieferung-actions`, `scripts/check.sh` green, push.
2. **Proof “Actions run”:** A run for the push appears in the Actions tab within a few minutes. No run → fallback path R1.
3. **Proof B1:** The job `deploy` delivers the preview to the existing project. Success and smoke test green → continue with 5. Error during the upload → error message to the PO, decision B2 or B3 (PO step 4).
4. After B2/B3: Start the workflow manually with `create_project = true` on the story branch (or create the project in the dashboard), check the subdomain, deliver the preview again.
5. Release 2 PR to `main` (contains US-018); state the preview address and smoke test result in the PR. PO merges (Approval 2) → production is delivered; supervisor checks `https://<projekt>.pages.dev` (smoke test green in the run, app loads on the iPhone).
6. Bring `main` into `claude/modest-allen-r07zk8`; from then on, Release 2 previews are created via Actions.
7. Maintain `docs/plan/STATUS.md` (only writer: supervisor) and the story status.
- Effort 0.25 days (without waiting time).

### T4 – Operations docs · `tech-writer` · after T3/step 3 (project path known)
- **Files:** `docs/manual/hosting-cloudflare.md` (rewrite: delivery via Actions, key, rotation with expiry date, preview address from the job summary, rollback, emergency path), `README.md` (section on the check chain: stage 28 rules, 29, 60; “Update actions and Wrangler” with `verify-action-pins.mjs`), `CHANGELOG.md` (operations entry, only writer in this step), `docs/manual/handtest-iphone.md` (only the passage “Find the address of the test installation”).
- Effort 0.5 days.

### T5 – Update the architecture · `architect` · after Approval 1 and T3
- **Files:** `docs/architecture/adr/0010-auslieferung-per-github-actions.md` (status, results of the “to be checked” items), `docs/architecture/adr/0008-hosting-cloudflare-pages.md` (note “Decision on delivery superseded by ADR-0010”), `docs/architecture/arc42.md` (section 7: turn the proposal into the valid deployment view, sections 9 and 11), `docs/architecture/tech-radar.md` (row “Delivery” from ADR-0010, section 4).
- Effort 0.25 days.

## Order and parallelism
```mermaid
flowchart LR
  F1["Approval 1 PO<br/>(ADR-0010, project path, open decisions)"] --> T0["T0 Story US-018"]
  F1 --> PO["PO steps 1–3<br/>key, account ID, secrets"]
  T0 --> T1["T1 Workflow + scripts/deploy"]
  T0 --> T2["T2 Stage 28 + pin check"]
  T1 --> T3["T3 Integration, proof of Actions + B1,<br/>PR to main, Approval 2"]
  T2 --> T3
  PO --> T3
  T3 --> T4["T4 Operations docs"]
  T3 --> T5["T5 Update the architecture"]
```
- T1 ∥ T2: no shared file (`scripts/deploy/verify-action-pins.mjs` belongs only to T2, all other files under `scripts/deploy/` only to T1).
- T4 ∥ T5: no shared file.
- Shared files: `CHANGELOG.md` only T4; `docs/plan/STATUS.md` only the supervisor; the main project's `package-lock.json` remains unchanged.

## Steps for the PO (click-by-click guide)
Menu names at Cloudflare and GitHub change occasionally; if something differs, look for the item with the same meaning. Do not store the key anywhere else, not in chat, email or a file.

**1. Create the API key at Cloudflare**
1. Open https://dash.cloudflare.com and sign in.
2. At the top right, click the person icon › “My Profile”.
3. On the left “API Tokens” › “Create Token”.
4. At the bottom, next to “Custom token”, click “Get started”.
5. Name: `github-actions-pages-deploy`.
6. Permissions: first selection “Account”, second “Cloudflare Pages”, third “Edit”. No further row.
7. Account Resources: “Include” › your account (not “All accounts”).
8. Client IP Address Filtering: leave empty.
9. TTL: start date today, end date in 6 months (e.g. 2027-06-10). Enter the date in your calendar as a reminder “Renew Cloudflare key”.
10. “Continue to summary” › check that it says only “Cloudflare Pages: Edit” for your account › “Create Token”.
11. Copy the key that is displayed (it is shown only once) and paste it directly in step 3.3.

**2. Look up the account ID**
1. In the Cloudflare dashboard, on the left “Workers & Pages” (or “Compute” › “Workers & Pages”).
2. The column on the right shows “Account ID” with a copy icon › copy it. Alternatively, it is in the address bar: `dash.cloudflare.com/<Account-ID>/…` (32 characters, 0–9 and a–f).

**3. Create the secrets at GitHub**
1. Open https://github.com/thekweigon/werkstoffkompass.
2. “Settings” (tab at the top) › on the left “Secrets and variables” › “Actions”.
3. Tab “Secrets” › “New repository secret” › Name `CLOUDFLARE_API_TOKEN`, value = key from step 1 › “Add secret”.
4. Once more “New repository secret” › Name `CLOUDFLARE_ACCOUNT_ID`, value = account ID from step 2 › “Add secret”.
5. Check: Both names are in the list (the values are no longer visible, that is correct).
6. Please also check: “Settings” › “Actions” › “General” › “Actions permissions” is set to “Allow all actions and reusable workflows” or allows at least actions from GitHub (`actions/*`). If GitHub shows a notice about a restriction here or while you create the secrets: screenshot to the supervisor.
7. Report to the supervisor: “Secrets created”. Never pass on the key itself.

**4. Only if the supervisor reports that the existing project rejects the upload (decision B2 or B3)**
- **B3 (new address, no outage):** delete nothing. Give the supervisor the project name you want (e.g. `werkstoffkompass-app`); the app is then at `https://<name>.pages.dev`. On the iPhone, delete the app from the Home Screen and add it again from the new address.
- **B2 (same address, short outage, risk of a name suffix):** in one go with the supervisor, not overnight:
  1. Cloudflare › “Workers & Pages” › project `werkstoffkompass` › “Settings” › at the very bottom “Delete project” › type the project name › confirm. From now on the app is offline.
  2. Report “deleted” to the supervisor. The supervisor starts the workflow with `create_project` (or you create a project named `werkstoffkompass` in the dashboard under “Workers & Pages” › “Create” › “Pages” › “Upload assets”/“Direct Upload”, without uploading files, if the dashboard allows that).
  3. Check the address shown: exactly `<projekt>.pages.dev`? If it has a suffix (e.g. `<projekt>-1ab.pages.dev`), do nothing further and report it to the supervisor; you then decide between “accept the suffix” (as B3) and “wait and try again later”.
- The supervisor performs the manual workflow start; if GitHub allows only you to do that: repository › “Actions” › on the left “CI” › “Run workflow” › branch `story/US-018-auslieferung-actions` › check `create_project` › “Run workflow”.

**5. Approval 2:** Merge the PR “US-018: Auslieferung per GitHub Actions” (US-018: Delivery via GitHub Actions) after checking it. About 10 minutes later, production has been newly delivered; the supervisor confirms the smoke test.

**Renewing the key (every 6 months or if you suspect a problem):** Repeat step 1 › at GitHub, choose “Update” for the secret `CLOUDFLARE_API_TOKEN` and enter the new value › supervisor starts a run › at Cloudflare, delete the old key under “API Tokens”.

## Fallback path
| Case | Procedure |
|---|---|
| R1: Actions do not start or secrets cannot be created | Delivery by hand by the PO on his computer: get the repository version, `npm ci`, `scripts/check.sh` green, `npx wrangler@<version from scripts/deploy/package.json> login` (browser sign-in, no key), `npx wrangler@<version> pages deploy dist --project-name werkstoffkompass --branch <branch>`. The supervisor provides step-by-step instructions. In parallel, continue clarifying the matter with GitHub. In case of a permanent outage: reassess repository hosting (separate ADR). |
| R2: Upload to the existing project rejected | PO step 4 (B2 or B3). |
| R3: Name suffix after B2 | Accept the suffix (docs, Home Screen again) or wait; until then production is at the address with the suffix. |
| R4: Smoke test red after delivery (e.g. `_headers` not applied) | Preview: no harm, fix the cause. Production: in the dashboard “Rollback” to the previous deployment (B1), otherwise a revert PR; record the finding in ADR-0010. If `_headers` stays ineffective with Direct Upload, that is an architecture finding (new ADR, e.g. headers via a Pages function). |
| R5: New delivery faulty | Dashboard “Rollback” or re-run of an older green run (artifact 14 days), permanently via a revert PR. |
| R6: GitHub app allowed again | No going back needed; A1 stays (tested build). Optionally, Git integration in a new project later (separate decision). |

## Risks
- Unproven vendor statements (ADR-0010, “to be checked”) – each one is clarified in T3 by a harmless preview run before anything is deleted.
- Every push now starts the check chain (~9 minutes). Many tiny commits (e.g. manual test log) use up Actions minutes; `cancel-in-progress` dampens this. If minutes run short, the PO decides on `paths-ignore` for `docs/**` on non-`main` branches.
- Manual test versions with a deliberately invalid catalog are no longer delivered as a preview (check chain red). Open PO decision, see below.
- Secret in the repository storage: minimal scope, time-limited, only in the delivery step, guards W3–W6.

## Open decisions of the PO (part of Approval 1)
1. Accept ADR-0010 (A1 + C4).
2. Project path if B1 fails: B2 (same address, outage, risk of a suffix) or B3 (new address). Recommendation B2, but test B1 first.
3. Previews only with a green check chain, also for manual test versions (recommendation: yes; for invalid test catalogs the supervisor provides versions that pass the check chain, or asks case by case).
4. Trigger `pull_request` is dropped in favor of `push` on all branches (recommendation: yes).
5. Since when have Actions runs no longer been starting (before or after 2026-12-10, 10:12 UTC)? Helps to assess whether Actions continue to run.
