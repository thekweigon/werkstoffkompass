# ADR-0010: Delivery to Cloudflare Pages via GitHub Actions and Wrangler (Direct Upload)

> English version of [`docs/architecture/adr/0010-auslieferung-per-github-actions.md`](../../../architecture/adr/0010-auslieferung-per-github-actions.md). The German file is the source.

- **Status:** accepted (Approval 1 PO, 2026-12-10; fallback B2; implementation as US-018 on the working branch together with release 2)
- **Note:** supplemented by [ADR-0011](0011-ueberbrueckung-auslieferung-aus-cloud-umgebung.md) (accepted, Approval 1 PO 2026-12-10): bridging through delivery from the cloud working environment as long as GitHub Actions do not run. This decision remains the target path.
- **Note:** supplemented by [ADR-0013](0013-auslieferung-build-kennung-und-abgleich-main.md) (accepted, Approval 1 PO 2026-12-28, US-023): build ID `dist/build-id.json` and checks in `deploy.sh` before every call of Wrangler. ADR-0013 replaces here the line “Further Wrangler options” (section 1) and the sentence on the emergency path without Actions (section 7). The other statements continue to apply.
- **Date:** 2026-12-10
- **Reference:** ADR-0008 (replaces there the section “Decision”, the sentence “Cloudflare builds from the repository itself (Git integration); the GitHub Actions CI … does not deploy. No secret needed in the repository or in CI.” and the table “Settings in the Cloudflare project”), ADR-0006 (check chain), ADR-0009 (service worker, `_headers`), US-017 (actions by SHA, stage 28), NFR-02, NFR-08, quality goal 3 (security), quality goal 1 (functional suitability: only what has been checked is delivered)

Marking: **“to be checked”** marks statements about Cloudflare or GitHub that could not be backed by a reachable source in this session (vendor documentation not retrievable). They are clarified in task T0 of the plan `docs/plan/hosting-actions.md` before anything is deleted.

## Context
- Cloudflare Pages (project `werkstoffkompass`, production `main` → https://<projekt>.pages.dev, preview per branch) has so far been connected to the repository via the GitHub app “Cloudflare Workers and Pages” (ADR-0008). Cloudflare builds itself; GitHub Actions is only the quality gate.
- The Git connection of Cloudflare Pages has failed: the GitHub app can no longer be authorized. Cloudflare reports “The project is linked to a repository that no longer exists”; since then there has been no new delivery. Production still shows the last version (release 0.1.0).
- The PO has decided (2026-12-10): stay with Cloudflare and deliver via GitHub Actions with Wrangler and an API key as a repository secret. The clarification with GitHub is running in parallel.

### Finding on GitHub Actions (checked 2026-12-10 via `gh api …/actions/runs`)
| Run | Event | Branch | Start (UTC) | Duration | Result |
|---|---|---|---|---|---|
| 48522557058 | push | main (merge PR #4) | 2026-12-10 10:12 | 8:40 min | success |
| 48424993273 | pull_request | claude/modest-allen-r07zk8 | 2026-12-09 22:53 | 9:10 min | success |
| 48414635619 | push | main (merge PR #3) | 2026-12-09 21:56 | 6:53 min | success |

- 7 runs in total, all of the workflow “CI”, triggered by the PO. The most recent run (2026-12-10 10:12 UTC) ran completely and was green – so Actions did run for this repository, at least up to that time. Since when runs have no longer been starting is **to be checked** (question to the PO).
- Since 10:12 UTC there have been no runs, although many commits were pushed to `claude/modest-allen-r07zk8`. This is explained by the triggers in `.github/workflows/ci.yml`: `pull_request` (every PR) and `push` only on `main`. Since the merge of PR #4, no PR has been open, so no push triggers a run. This is **no** indication of a failure of Actions, but also no proof that new runs start today. The proof is the first push with the new trigger (plan, T1).
- Querying the Actions settings (`…/actions/permissions`) is blocked by the proxy from this session; whether Actions are restricted in the repository is **to be checked** (PO: Settings › Actions › General).

## Options

### A. Delivery path (PO decision: A1)
| Option | Advantages | Disadvantages |
|---|---|---|
| **A1: GitHub Actions builds, checks and uploads `dist/` via Wrangler (Cloudflare Pages Direct Upload)** | no GitHub app needed; exactly the checked build is delivered (today Cloudflare builds anew, independently of the check chain); address, `_headers`, rollback and CDN stay; hosting decision ADR-0008 remains valid | one secret (API key) in the repository secret store; one new build dependency (Wrangler); Actions minutes |
| A2: Netlify via CLI from Actions | same mechanics as A1, `_headers` compatible | change of host: new address, new account, new origin (home screen app has to be added again); same secret issue; no advantage over A1 |
| A3: GitHub Pages | no additional account and no third-party secret | costs money for a private repository; no HTTP headers of our own (CSP without `frame-ancestors`, no `no-cache` for `sw.js` – ADR-0009 AK-7 cannot be met); no preview per branch |
| A4: Wait until the Git connection works again | no effort, no secret | duration unknown; release 2 can neither be tested on the preview nor delivered; iPhone manual tests blocked |

### B. Cloudflare project
| Option | Advantages | Disadvantages |
|---|---|---|
| **B1: deploy to the existing project `werkstoffkompass` via `wrangler pages deploy`** | address, deployment history and rollback stay; no downtime | whether a Git-connected project accepts direct uploads is **to be checked** (result open; from memory, only the opposite direction is documented: a Direct Upload project cannot be connected to Git afterwards). The test is cheap and without risk (preview delivery, see decision 1). An orphaned Git project could keep trying unsuccessfully to build on every push (noise, no damage); switch off automatic builds if possible (**to be checked** whether the setting is reachable when the connection is cut) |
| B2: delete the old project, create it anew under the same name as a Direct Upload project | clean state without a Git connection | short downtime of production between deletion and first delivery; deployment history and rollback targets are lost; **risk of a name suffix:** if the subdomain `<projekt>.pages.dev` is not free immediately after deletion, Cloudflare assigns an address with a suffix (e.g. `<projekt>-xyz.pages.dev`) – behavior and waiting time **to be checked**; not reversible |
| B3: additional Direct Upload project with a new name (e.g. `werkstoffkompass-app`) | no downtime, old project stays as a fallback | new address = new origin: home screen app has to be added again; change bookmarks and manual test documentation. Today (0.1.0 without offline storage) is the cheapest time for a change of address; after release 2, stored catalogs would be lost |

### C. Tool for uploading (new dependency)
| Option | Advantages | Disadvantages |
|---|---|---|
| C1: `cloudflare/wrangler-action@<SHA>` (currently v4.1.3, tag commit `953926a2e2182532811c01a25e53647d93bf07c0`, determined via `git ls-remote` 2026-12-10) | maintained by the vendor; returns the deployment address as output | two layers: the action installs Wrangler at runtime via `npm` **without a lockfile** – transitive packages unpinned, no `npm audit`; the action sees the API key; a second version (`wranglerVersion`) must additionally be set exactly |
| C2: `npx --yes wrangler@<exakte Version>` | one layer, main package exact | transitive packages resolved at runtime (unpinned, not checked) |
| C3: Wrangler as an exact `devDependency` in the main `package.json` | lockfile with integrity hashes; stage 60 checks it | every installation (agent worktrees, CI gate, local) pulls in Wrangler including runtime binaries (large) – slower; audit messages of the delivery tool turn the product gate red |
| **C4: mini package of our own `scripts/deploy/package.json` + `package-lock.json` with exact Wrangler, installed only in the delivery job via `npm ci --prefix scripts/deploy`** | lockfile with integrity hashes for all transitive packages; no third-party action sees the key; main installation unchanged; checkable via `npm audit --prefix scripts/deploy` | maintain a second lockfile (update per release like the action SHAs) |

## Decision (proposed)
**A1 + B1 (fallback B2, alternative B3 at the PO's choice) + C4.**

### 1. Project and addresses
- The target is the existing project `werkstoffkompass`. The first attempt is a **preview** delivery (branch `claude/modest-allen-r07zk8`), never production; this leaves production untouched if B1 fails.
- If B1 fails (error message of the upload, e.g. because of the Git connection), the PO decides between B2 (same address, risk of a name suffix, short downtime) and B3 (new address, no downtime). Recommendation: B2, because the address is established with the PO and in the documentation; before deleting, clarify in T0 whether the subdomain becomes free immediately. The new project is created via `wrangler pages project create werkstoffkompass --production-branch main` (manually triggered workflow, see 3.) or in the dashboard. Before every production delivery, the delivery script checks that the project has the expected subdomain `<projekt>.pages.dev` (variable `PAGES_EXPECTED_SUBDOMAIN`), and otherwise aborts – a name suffix is thus noticed instead of silently deploying to a different address.
- **Production** = delivery with `--branch main` (production branch of the project). **Preview** = `wrangler pages deploy dist --project-name werkstoffkompass --branch <branch>`; addresses `https://<hash>.<projekt>.pages.dev` (per delivery) and, as an alias, `https://<branch-kurz>.<projekt>.pages.dev` – branch name in lower case, characters other than `a-z0-9` become `-`, length limited (**to be checked**: exact rule; observed: `claude/modest-allen-r07zk8` → `<branch>.<projekt>.pages.dev`, see `docs/plan/STATUS.md`). The script reads the actual address from the Wrangler output and writes it to the job summary instead of calculating it itself.
- Further Wrangler options: `--commit-hash "$GITHUB_SHA"`, `--commit-dirty=true` (the build does not come from a Git checkout in Wrangler's sense), telemetry off (`WRANGLER_SEND_METRICS=false`).
  - **Replaced by ADR-0013, decision 3 (2026-12-28):** `--commit-hash` is always the checked `HEAD` (also without `GITHUB_SHA`); `--commit-dirty` is `false` if the build ID and the working copy are unchanged, otherwise `true`. Telemetry stays off.

### 2. `_headers`, SPA behavior, redirects
- Unchanged. `dist/` is the same folder as today (`npm run build`, stage 40 checks `dist/_headers`). Pages also evaluates `_headers` (and `_redirects`) in the uploaded folder with Direct Upload; this is vendor behavior for both paths, but **to be checked** here. Automatic proof: After every delivery, a smoke test (`scripts/deploy/smoke.sh <adresse>`) checks via `curl -I`: `/` returns 200 with `Content-Security-Policy` (begins with the meta CSP, contains `frame-ancestors 'none'`), `X-Frame-Options: DENY`; `/sw.js` (if in the build) with `Cache-Control: no-cache`; `/data/catalog.json` 200. If the smoke test fails, the job is red.
- The redirect `/index.html` → `/` and serving `index.html` for unknown paths without a `404.html` are properties of Pages delivery, not of the build path; they stay (hash routing does not need them anyway, ADR-0004).
- The Cloudflare environment variable `NODE_VERSION` is dropped; in Actions, Node comes from `.nvmrc`.

### 3. Workflow (`.github/workflows/ci.yml`, one workflow, two jobs)
- **Triggers:** `push` on all branches (`branches: ['**']`, no tags) and `workflow_dispatch` (manual, e.g. to deliver again; optional input `create_project` only for B2/B3). The trigger `pull_request` is dropped: the repository is private, all branches are in the repository itself; the push run reports its status on the same commit and thus also in the PR. No `pull_request_target`, no `workflow_run`.
- **Permissions:** at workflow level `permissions: contents: read`, no others. `actions/checkout` with `persist-credentials: false`.
- **Job `quality-gate`** as today (`npm ci`, browsers, `scripts/check.sh`, `scripts/trace.sh`). After that, it uploads exactly the checked `dist/` as an artifact (`actions/upload-artifact`, retention 14 days). Stage 40 builds, stage 50 only rebuilds if sources are newer; after the run, `dist/` is the tested build.
- **Job `deploy`:** `needs: quality-gate`, so only after a green check chain. Condition `if: github.repository == 'thekweigon/werkstoffkompass' && (github.event_name == 'push' || github.event_name == 'workflow_dispatch')` – it does not run in forks and for foreign events (forks do not get the secrets anyway). Steps: checkout (only for `scripts/deploy/`), Node from `.nvmrc`, `npm ci --prefix scripts/deploy`, download artifact `dist` (`actions/download-artifact`), `scripts/deploy/deploy.sh`, `scripts/deploy/smoke.sh`. No `npm ci` of the main project and no test browsers in this job: the key is never in a job in which the entire development supply chain ran.
- **Secrets** `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` only as `env:` of the delivery step, not at job or workflow level.
- **No expressions in scripts:** Branch name, commit message and other values supplied by the event reach `run:` blocks only via `env:`, never as `${{ … }}` in the script text (protection against command injection via branch names).
- **Concurrency:** at workflow level `concurrency: ci-${{ github.ref }}`; on non-`main` branches, a new push cancels the current run (`cancel-in-progress`), on `main` a run that has started finishes and only the most recent waiting one follows – production is never overwritten by an older version.
- **Consequence for the preview:** A preview is only created with a green check chain. Deliberately invalid catalog versions for manual tests (e.g. US-015) make stage 26 fail and are not delivered; the supervisor provides such versions via a test catalog file that meets the delivery rules, or the PO decides case by case (open decision, see plan).

### 4. Wrangler dependency (C4)
- `scripts/deploy/package.json` (private, without scripts) with `wrangler` in an **exact** version (as of 2026-12-10: `4.173.1`, `npm view wrangler version`; the developer sets the version that is current at the time of implementation) and a checked-in `package-lock.json`. Installed exclusively in the job `deploy`.
- **Justification as a new dependency:** Without Wrangler (or the equivalent Cloudflare API with upload code of our own), Direct Upload is not possible; the vendor CLI carries less do-it-yourself risk than an API client of our own. Wrangler is purely a delivery dependency: not part of `dist/`, no runtime dependency, no effect on ADR-0001.
- **Check:** Stage 60 additionally audits `scripts/deploy` (`npm audit --prefix scripts/deploy --audit-level=high`) as soon as the lockfile exists.
- **Update:** manually per release like the action SHAs (ADR-0006/0008, US-017), checkpoint in the release checklist.
- **Tech radar (proposal, enter after acceptance):** row “Delivery of static web apps | Cloudflare Pages via Direct Upload from GitHub Actions; Wrangler in an exact version with its own lockfile (`scripts/deploy/`); no third-party host actions; only the artifact tested by the check chain is delivered”.

### 5. Actions by SHA (stage 28)
- Newly used: `actions/upload-artifact` and `actions/download-artifact` (both from the organization `actions`, like `checkout`/`setup-node`). No Cloudflare action (C4).
- **Determine the SHA:** `git ls-remote https://github.com/actions/upload-artifact 'refs/tags/v<X.Y.Z>' 'refs/tags/v<X.Y.Z>^{}'` – for annotated tags, the `^{}` line (the commit) applies, otherwise the only line. Entry `uses: actions/upload-artifact@<40 Hex> # v<X.Y.Z>`.
- **Check the SHA:** Stage 28 checks the format offline (existing). New (plan, T2): (a) the version comment `# vX.Y.Z` is mandatory for external actions; (b) an online check script `scripts/deploy/verify-action-pins.mjs` (not part of `check.sh`, because it depends on the network) compares every SHA with the tag from the comment via `git ls-remote` against the **original repository** – this rules out SHAs from forks that would be reachable via the original repository. Called on every update and in the release checklist.
- In addition, cheap workflow guards in stage 28 (plan, T2): no `pull_request_target`/`workflow_run`; workflow-level `permissions:` present and nowhere `write`; `secrets.` only in jobs with `needs: quality-gate`; no `${{ github.event.…`, `${{ github.head_ref` or `${{ github.ref_name` inside `run:` blocks.

### 6. API key
- **Type:** Cloudflare “API Token” (not the global API key), custom. **Permission:** only “Account › Cloudflare Pages › Edit”; **account resources:** only the PO's one account; no zone permissions. That “Pages Edit” is sufficient for `pages deploy`, `pages project list` and `pages project create` when `CLOUDFLARE_ACCOUNT_ID` is set is **to be checked** (expectation: yes; if Wrangler additionally queries user details, “User › User Details › Read” is the smallest addition).
- **Expiry:** limited, end date 6 months after creation. IP filter not set (addresses of the GitHub runners change).
- **Storage:** GitHub › Repository › Settings › Secrets and variables › Actions › Repository secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. The account ID is not a secret, but as a secret it is masked in logs. GitHub environments with branch protection for production would be stricter, but are not available for private repositories in the free plan (**to be checked** per account plan); therefore repository secrets.
- **Rotation:** at the latest on the expiry date and immediately if there is any suspicion: (1) create a new key of the same type, (2) overwrite the secret in GitHub, (3) start the workflow manually (preview), (4) delete the old key at Cloudflare. Reminder in the PO's calendar; the expiry date is in `docs/manual/hosting-cloudflare.md` (without the key).
- Whether repository secrets can be created is **to be checked** (step 3 of the PO instructions shows it directly).

### 7. Rollback
- Cloudflare › project › Deployments › earlier production deployment › “Rollback” – also applies to Direct Upload deployments (**to be checked**); with B2 only from the first new delivery on.
- Alternatively: revert commit on `main` (via PR); the workflow delivers after a green check chain. “Re-run” of an old run delivers its version again as long as the artifact is retained (14 days).
- Emergency path without Actions (Actions not available): locally `scripts/check.sh` green, then `npx wrangler@<Version aus scripts/deploy/package.json> pages deploy dist --project-name werkstoffkompass --branch main` after `wrangler login` (browser sign-in, no key in the repository). Only by the PO or on his computer; described in the plan.
  - **Replaced by ADR-0013, decision 4 (2026-12-28):** Emergency path from the Mac only via `scripts/deploy/deploy.sh` with an account-bound key and account ID from the environment, step by step according to `docs/manual/auslieferung-mac.md`. A direct call of `wrangler pages deploy` after `wrangler login` bypasses all checks and is no longer documented.

## Consequences
- Exactly the tested build is delivered (today Cloudflare built anew independently). Production changes about 10 minutes after the merge into `main` (duration of the check chain), no longer in parallel to the check chain.
- For the first time, there is a secret with the repository. Protection: minimal, time-limited key; only in the delivery step; no third-party action code with access; no runs for forks; no expressions in scripts. A leaked key allows deliveries to Pages projects of the account (defacement of the app), no DNS or account changes.
- Every push to a branch now starts the check chain (previously only PRs and `main`). Runtime about 9 minutes; with many small commits, `cancel-in-progress` limits the consumption. The free allowance for private repositories and the monthly number of Pages deliveries in the free plan are **to be checked**; in case of a bottleneck: `paths-ignore` for pure documentation commits on non-`main` branches (PO decision).
- No more Cloudflare comment with the preview address in the PR (it came from the GitHub app); the address is in the job summary of the run.
- The red check “Workers Builds” of the old Worker link (STATUS.md) is independent of this; it disappears with the app connection.
- If the Git connection works again, A1 still makes sense (tested build). Going back to the Git integration is only possible with a new Pages project if B2 was chosen (Direct Upload projects cannot be connected to Git afterwards – **to be checked**).
- Hosting neutrality stays: `dist/` unchanged; only `scripts/deploy/` and the job `deploy` are Cloudflare-specific.
