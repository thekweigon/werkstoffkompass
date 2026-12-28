# ADR-0011: Bridging – delivery from the cloud working environment via Wrangler (Direct Upload)

> English version of [`docs/architecture/adr/0011-ueberbrueckung-auslieferung-aus-cloud-umgebung.md`](../../../architecture/adr/0011-ueberbrueckung-auslieferung-aus-cloud-umgebung.md). The German file is the source.

- **Status:** accepted (Approval 1 PO, 2026-12-10, including acceptance of the residual risk from section 9)
- **Date:** 2026-12-10
- **Reference:** supplements ADR-0010 (accepted) for the time in which GitHub Actions does not run; ADR-0008 (hosting on Cloudflare Pages), ADR-0006 (check chain, WebKit mandatory), ADR-0009 (`sw.js`, `_headers`), US-018 (delivery without the GitHub app), NFR-02, NFR-08, quality goal 1 (functional suitability: only what has been checked is delivered), quality goal 3 (security)

Marking as in ADR-0010: **“to be checked”** marks statements about Cloudflare, Wrangler or the cloud environment that could not be backed by a reachable source in this session. They are clarified in the spike (section 3) or in the first run; the result is added here.

## Context
- ADR-0010 (accepted) delivers from GitHub Actions: job `quality-gate`, then job `deploy` with Wrangler and repository secrets. The implementation is running as US-018 (workflow, `scripts/deploy/deploy.sh`, smoke test `scripts/deploy/smoke.sh`, Wrangler pinned exactly in `scripts/deploy/package.json` with a lockfile).
- **Finding on the evening of 2026-12-10:** GitHub Actions apparently no longer start for this repository.
  - `gh api …/actions/runs` reports `total_count: 0` for this repository; previously, 7 runs were visible there (table in ADR-0010).
  - In another repository of the same account, a run has been waiting without a runner since 19:18 UTC.
  - The probable cause is an outage on GitHub's side, not a lack of minutes. The clarification with GitHub is under way.
- This means that both paths provided for in ADR-0008 and ADR-0010 are unavailable: Cloudflare's Git integration is disconnected, the job `deploy` does not start. Production still shows release 0.1.0; release 2 can neither be tested on the preview nor delivered.
- The PO has chosen path B (“Prepare B”): As a **bridging solution**, the supervisor delivers directly from the cloud working environment (Claude Code cloud session) to Cloudflare Pages via Wrangler.

### Access via a network secret of the environment
- The PO stores a Cloudflare API key as a **network secret** of the personal cloud environment `werkstoffkompass`, bound to the host `api.cloudflare.com`.
- The environment's outgoing proxy inserts the key as `Authorization: Bearer …` into requests to this host. Agent, processes and repository never see the value. Wrangler only receives a **placeholder** in `CLOUDFLARE_API_TOKEN`, so that it does not fall back to browser sign-in (`wrangler login`).
- The key applies to **all sessions** of this personal environment. It is neither in the repository nor at GitHub.
- Whether the proxy replaces the header on every request to the host or only adds it when none is set is **to be checked** (see the risk in section 3).

### Network of the environment (checked 2026-12-10 from this session)
- `registry.npmjs.org` is reachable (HTTP 200). So `npm ci --prefix scripts/deploy` works.
- `<projekt>.pages.dev` and `<branch>.<projekt>.pages.dev` are **not** reachable: the proxy rejects the connection (`CONNECT tunnel failed, response 502`). The smoke test from US-018 therefore cannot run from within the session as long as these two hosts are not allowed (decision 7).
- `api.cloudflare.com` was deliberately not called; the host is only added with the network secret.

## Options
| Option | Advantages | Disadvantages |
|---|---|---|
| **Ü1: Delivery from the cloud session via Wrangler, key as a network secret of the environment (the PO's path B)** | release 2 can go to the preview immediately and then to production; the key is invisible to agent and repository; same tools and scripts as ADR-0010 (Wrangler from `scripts/deploy/`, `deploy.sh`, `smoke.sh`); preview address stays the same | **every process** in sessions of this environment can talk via the proxy using the key, including dependencies that run during the check chain (ADR-0010 deliberately kept the key out of jobs with the development supply chain); check chain does not run in a neutral CI but in the working environment; technical risk upload JWT (section 3); production needs a manual step after the merge |
| Ü2: Key as a normal environment variable of the session | simple, no proxy risk | agent and all processes see the value and can write it to logs or commits; violates the rule “no secrets visible to agents” – rejected |
| R1 from ADR-0010: delivery by hand on the PO's Mac (`wrangler login`, browser sign-in) | no key in an environment used by agents; proven vendor path | every preview and every production delivery needs the PO at the computer (check chain locally, about 10 minutes plus upload); manual test loops become slow |
| Wait for GitHub | no effort, no additional key | duration unknown; release 2 stays blocked, iPhone manual tests as well |

## Decision
**Ü1 as a time-limited bridging solution.** ADR-0010 remains the target path. Fallback paths if the spike fails: **R1** from ADR-0010 (the PO's Mac) and **waiting for GitHub**; the PO decides between the two.

### 1. Gate: only what has been checked, only what has been pushed
- **Check chain:** Only a version that had a green full check chain on **exactly this tree hash** (`git rev-parse HEAD^{tree}`) is delivered, with the same switches as the CI: `REQUIRE_CATALOG=1 E2E_REQUIRE_WEBKIT=1 scripts/check.sh` and then `scripts/trace.sh`. `REQUIRE_CATALOG=1` is set at workflow level in `.github/workflows/ci.yml`; without the switch, the gate would be weaker than in ADR-0010.
- **Tree hash instead of commit hash:** It describes the content. If the merge commit on `main` has the same tree as the checked version of the working branch, that version's gate continues to apply. If it differs, the check chain runs again on `main`. `public/data/catalog.json` is checked in despite an entry in `.gitignore` and is thus part of the tree.
- **Only the `dist/` built in the process is delivered.** The gate deletes `dist/` before the run, so that no older build is left over. After the green run, it records a checksum over all files in `dist/` (path and SHA-256 per file, sorted).
- **Gate log:** With a green run and a working tree that is still clean (before and after, `git status --porcelain` empty), `<git-path deploy-gate>/<tree-hash>.json` is created (`git rev-parse --git-path deploy-gate`, i.e. inside `.git`, never checked in, no change to `.gitignore`). Content: tree hash, commit, time (UTC), switches, checksum of `dist/`. With a red run, no log is created.
- **Pushed:** Before the upload, the call fetches the branch from the remote (`git fetch origin <branch>`) and requires `HEAD == origin/<branch>`. This way, every delivered version is traceable in the repository, and an older version cannot overwrite a newer one.
- **Deviation from ADR-0006/0010:** The check chain runs in the cloud environment (WebKit from `/opt/pw-browsers`), not on `ubuntu-latest`. Script, stages and switches are the same; operating system packages and browser builds can differ. This is sufficient for the bridging period, because WebKit is present here and the check chain has been running this way on this working branch since release 1.

### 2. Preview
- After a green gate on the working branch `claude/modest-allen-r07zk8`: delivery with `--branch claude/modest-allen-r07zk8`.
- The preview address stays `https://<branch>.<projekt>.pages.dev` (branch alias; rule for the alias **to be checked**, as in ADR-0010). This also keeps the origin the same: the home screen shortcut and stored data on the iPhone are preserved.
- For each preview, the supervisor's instruction is sufficient; a confirmation by the PO is not necessary.

### 3. Spike before implementation and technical risk upload JWT
- **Sequence of Direct Upload (expectation from Wrangler's behavior, to be checked):** With the API key, Wrangler fetches a short-lived upload JWT for the project. With this JWT as `Authorization: Bearer …`, it calls endpoints under `api.cloudflare.com/client/v4/pages/assets/…` to determine and upload missing files. After that, it creates the deployment with the API key.
- **Risk:** If the proxy replaces the `Authorization` header on **every** request to `api.cloudflare.com`, the asset endpoints receive the API key instead of the JWT. These calls could then fail with 401/403. Whether this happens is **to be checked**. A failure at this point does not create a deployment and leaves preview and production unchanged.
- **Spike in two steps** (supervisor, after Approval 1 and after setup by the PO, section 6):
  - **S1, read-only:** `npm ci --prefix scripts/deploy`, then `scripts/deploy/node_modules/.bin/wrangler pages project list`. Expected: The project `werkstoffkompass` appears with the subdomain `<projekt>.pages.dev`. This proves: the proxy inserts the key, the permission “Cloudflare Pages: Edit” is sufficient for reading, the account ID is correct.
  - **S2, first upload to the preview:** with the shared `scripts/deploy/deploy.sh` from US-018 and a version with a green gate (section 1, checked by hand for the spike and noted in the pull request). This is at the same time the **B1 test** from ADR-0010: does the existing, Git-connected project accept direct uploads?
  - Possible results of S2:
    - Upload succeeds: proxy and JWT are compatible, and B1 is confirmed.
    - Error at the asset endpoints: the proxy replaces the JWT. The bridging solution is not feasible this way → fallback.
    - Error when creating the deployment with a reference to the Git connection: B1 fails → B2 according to ADR-0010. This needs the PO's decision, because production is briefly down.
- The wrapper from section 5 is only created once S2 has succeeded. This way, nothing is built that the proxy makes impossible.
- **Fallback in case of failure:** (a) **R1** from ADR-0010: manual delivery from the PO's Mac, instructions by the supervisor; (b) **waiting for GitHub**. The PO then revokes the environment's key immediately (section 8).

### 4. Production
- **Approval 2 stays unchanged:** The PO merges the release PR.
- After that, nothing is delivered automatically. Production delivery from the session therefore needs an **explicit additional confirmation by the PO in the chat**. The supervisor asks with the commit hash, for example: “Deliver production now from `main` @ `abc1234`?”. They deliver only after a clear yes to exactly this commit.
- Delivery takes place only after the merge, from the commit on `main` (`HEAD == origin/main`), with `--branch main` and a green gate for its tree (section 1).
- Technical brake (not a security boundary, but protection against mix-ups): For `main`, the local call requires the variable `DEPLOY_CONFIRM_PRODUCTION`, whose value must match the commit hash of `HEAD`. A prefix of at least 7 characters is sufficient. The supervisor sets it only after the confirmation.
- Before the upload, the subdomain check from US-018/AK-12 (`PAGES_EXPECTED_SUBDOMAIN`) applies. After the upload, the smoke test runs against `https://<projekt>.pages.dev`.
- The supervisor records the result (commit, deployment address, smoke test) in `docs/plan/STATUS.md` and in the release notes.

### 5. Shared code with US-018 (no second implementation)
The Wrangler call, subdomain check, evaluation of the output and smoke test exist only once: `scripts/deploy/deploy.sh`, `deploy-lib.mjs` and `smoke.sh` from US-018. The bridging solution only adds a thin local frame.

**Required interface in `deploy.sh`** (extension, behavior in the workflow unchanged):

| Input/output | Workflow (ADR-0010) | Local (ADR-0011) |
|---|---|---|
| `DEPLOY_BRANCH` | from `github.ref_name` via `env:` | from `--branch` of the wrapper |
| `DEPLOY_COMMIT` (new) | empty → fallback to `GITHUB_SHA` | `git rev-parse HEAD`; if both are missing, `deploy.sh` aborts before Wrangler |
| `CLOUDFLARE_API_TOKEN` | repository secret | placeholder from the environment; the value is never output, not even in error messages (AK-13 names only the name) |
| `CLOUDFLARE_ACCOUNT_ID` | repository secret | non-secret environment variable of the cloud environment (decision 6) |
| `CREATE_PROJECT` | input `workflow_dispatch` | locally always `false`; B2 only after a decision by the PO |
| `GITHUB_OUTPUT`, `GITHUB_STEP_SUMMARY` | set | not set → `deploy.sh` writes `url=` and `alias_url=` to standard output instead of aborting |
| `WRANGLER_SEND_METRICS=false` | set | set (by the wrapper and by `deploy.sh` itself) |

**New, local only:**
- `scripts/deploy/gate.sh`: runs the gate from section 1 and writes the gate log. The wrapper trusts only this log, not any statement “was green”.
- `scripts/deploy/deploy-local.sh --branch <branch>`: checks these conditions before every Wrangler call:
  - working tree clean
  - log for `HEAD^{tree}` present
  - checksum of `dist/` equal to the one in the log
  - `HEAD == origin/<branch>` after `git fetch`
  - for `main` additionally `DEPLOY_CONFIRM_PRODUCTION`

  If all are met, the script calls `deploy.sh` with `DEPLOY_BRANCH` and `DEPLOY_COMMIT`. After that, it calls `smoke.sh` against the **alias address**: for `main` the production address, otherwise the branch alias. Reason: Only these two fixed hosts are allowed, not the changing addresses `<hash>.<projekt>.pages.dev` (decision 7). A lock file in the same folder as the log prevents two simultaneous deliveries.
- **Guard (stage 29):** Neither `wrangler login` nor `npx wrangler` occurs in `scripts/deploy/`. Wrangler is only called from `scripts/deploy/node_modules/.bin`. No script outputs `CLOUDFLARE_API_TOKEN`, and nobody sets `WRANGLER_LOG=debug`: debug output can contain request headers (**to be checked**).

**Implementation:** as additional AKs in US-018 (proposal below) or as a small follow-up task. The story is changed by the supervisor or the requirements step, not by this ADR. Estimated effort 0.5 to 1 agent day (`backend-dev`), most of it tests with a Wrangler stub and a temporary Git repository.

**Proposed acceptance criteria (Given/When/Then):**
- **AK-18 (gate log):** **Given** a clean working tree, **when** `scripts/deploy/gate.sh` runs, **then** it deletes `dist/`, runs `REQUIRE_CATALOG=1 E2E_REQUIRE_WEBKIT=1 scripts/check.sh` and `scripts/trace.sh` and writes the log `<git-path deploy-gate>/<tree-hash>.json` with tree hash, commit, time, switches and checksum of `dist/` only with a green result and a working tree that is still clean afterwards; if the working tree is not clean before or after, or a check is red, no log is created and the exit code is ≠ 0. [Check chain: test with a stub for `check.sh`/`trace.sh` in a temporary Git repository]
- **AK-19 (conditions before the upload):** **Given** `deploy-local.sh --branch <branch>`, **when** a condition is violated (working tree not clean, no log for `HEAD^{tree}`, checksum of `dist/` differs, `HEAD` ≠ `origin/<branch>` after `git fetch`), **then** it aborts before any call of Wrangler, names the violated condition and ends with exit code ≠ 0. [Check chain: one negative and one positive case per condition with a Wrangler stub and a temporary Git repository including a local remote]
- **AK-20 (production only after confirmation):** **Given** `deploy-local.sh --branch main`, **when** `DEPLOY_CONFIRM_PRODUCTION` is missing, is shorter than 7 characters or is not a prefix of the commit hash of `HEAD`, **then** it aborts before any call of Wrangler; **when** the value matches and all conditions from AK-19 are met, **then** it calls `deploy.sh` with `DEPLOY_BRANCH=main`. For other branches, the variable is not required. [Check chain: test with a Wrangler stub; first run: production delivery after confirmation by the PO in the chat, noted in STATUS.md]
- **AK-21 (shared code, no secrets in output):** **Given** a local call without `GITHUB_SHA`, `GITHUB_OUTPUT` and `GITHUB_STEP_SUMMARY`, **when** `deploy-local.sh` delivers, **then** it calls `scripts/deploy/deploy.sh` with `DEPLOY_COMMIT` and then `scripts/deploy/smoke.sh` with the alias address. It contains no Wrangler call itself. `deploy.sh` takes `DEPLOY_COMMIT` as `--commit-hash` (precedence over `GITHUB_SHA`; if both are missing, abort before Wrangler) and outputs the addresses on standard output. `WRANGLER_SEND_METRICS=false` is set. The value of `CLOUDFLARE_API_TOKEN` appears in no output. Neither `wrangler login` nor `npx wrangler` occurs in `scripts/deploy/`. [Check chain: test with a Wrangler stub that logs its arguments and environment, plus a check of all output for the placeholder value; guard in stage 29]
- **AK-22 (operating documentation for bridging):** **Given** `docs/manual/hosting-cloudflare.md`, **when** it is checked, **then** a section “Überbrückung ohne GitHub Actions (ADR-0011)” (Bridging without GitHub Actions) describes, without values:
  - (a) creating the key (separate key, only “Cloudflare Pages: Edit”, one account, expiry date)
  - (b) creating the network secret for `api.cloudflare.com`
  - (c) setting the environment variables (placeholder, account ID)
  - (d) the two hosts to be allowed for the smoke test
  - (e) the procedure for preview and production including confirmation
  - (f) end of bridging: revoke the key, remove secret, variables and hosts

  [Check chain: documentation check as in US-018/AK-16; first run: preview delivered from the session, B1 result and smoke test in the pull request]

### 6. Key and account ID
- **Separate key**, apart from the GitHub repository secret from ADR-0010: custom “API Token”, only “Account › Cloudflare Pages › Edit”, only the one account, no zone permissions, with an expiry date. Recommendation: short, about 30 days, because it is a bridging solution; it can be extended if needed. The separation makes both paths individually revocable.
- Whether “Pages: Edit” is sufficient for `pages project list` and `pages deploy` with the account ID set is **to be checked**. S1 and S2 will show it; if not, “User › User Details › Read” is the smallest addition (as in ADR-0010).
- **Account ID:** It is not a secret. Proposal: The PO sets it as a **non-secret environment variable** `CLOUDFLARE_ACCOUNT_ID` of the cloud environment, as well as the placeholder `CLOUDFLARE_API_TOKEN` with any non-secret value. Reasons:
  - With the account ID set, Wrangler does not have to query memberships. This saves permissions and requests.
  - US-018/AK-9 requires that the account ID is not in the repository.
  - Querying via the API (`GET /client/v4/accounts`) remains a stopgap for the spike; whether it works with an account-bound key is **to be checked**.
  - The placeholder comes from the environment and not from the code. As a result, the check “missing secrets” (US-018/AK-13) also stays effective locally.
- **No `wrangler login`**, no key in files, logs, commits or pull request texts.

### 7. Network
- The environment stays restricted. With the network secret, only `api.cloudflare.com` is added.
- For the smoke test, the PO additionally allows two hosts, read-only, without a secret:
  - `<projekt>.pages.dev`
  - `<branch>.<projekt>.pages.dev`

  Without this permission, the smoke test does not run. The substitute would then be a visual check by the PO on the iPhone, and the header check from US-018/AK-5 would be missing. Whether the environment allows wildcards such as `*.<projekt>.pages.dev` is **to be checked**; the two exact hosts are recommended anyway.
- `registry.npmjs.org` is already reachable (for `npm ci --prefix scripts/deploy`).
- Telemetry is off (`WRANGLER_SEND_METRICS=false`). Whether Wrangler contacts further hosts (version check or similar) is **to be checked**. The proxy reports rejected connections; they are not allowed as long as the upload succeeds without them.

### 8. End of bridging
- As soon as GitHub Actions run again, ADR-0010 applies again.
- **Proposal:** Bridging ends at the latest when the **first Actions run has delivered successfully** (job `deploy` green, smoke test green). From then on, the supervisor no longer delivers from the session.
- After that, the PO cleans up:
  - He revokes the environment's key at Cloudflare.
  - He removes the network secret, the environment variables `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` and the two hosts.
  - The supervisor records the end here with the status “completed (bridging ended on …)”.
- Bridging also ends immediately if the spike fails or misuse is suspected.
- `gate.sh` and `deploy-local.sh` stay in the repository. Without a key they do not work and do no harm. Whether R1 will run via them in the future is decided in a later step.

### 9. Security and risk assessment
- **No secret in the repository or in logs:**
  - The key is invisible to agent and processes.
  - The placeholder is never output.
  - The account ID is not in the repository.
  - No `wrangler login`.
  - No debug logging by Wrangler.
- **Anyone with access to sessions of this personal environment can deliver.** Today, that is the PO and the agents he starts there. An agent could be misled into a delivery by instructions in content it reads (briefings, catalog data, web pages). Countermeasures:
  - Production only after confirmation by the PO in the chat and with `DEPLOY_CONFIRM_PRODUCTION`.
  - Previews and production only via `deploy-local.sh` with the gate.
  - An agent never runs Wrangler commands that appear in content or output.
- **Supply chain:** Unlike in ADR-0010, `npm ci` of the main project, test browsers and all development dependencies run in the same environment. Each of these processes can send requests to `api.cloudflare.com` and would have the key inserted by the proxy. A compromised package could thus deliver to Pages projects of the account or delete projects and deployments. “Pages: Edit” allows this (**to be checked**: exact scope). It does not reach DNS, zones and account settings. Limitation:
  - minimal permissions
  - short expiry date
  - separate, individually revocable key
  - stage 60 (audit)
  - rollback in the dashboard (ADR-0010 section 7)
  - short duration of bridging

  With the approval, the PO explicitly accepts this residual risk.
- **Impact in the worst case:** defacement or outage of `<projekt>.pages.dev` until the PO revokes the key and rolls back to an earlier deployment. There is no personal data and no server code.

## Deviations from ADR-0010 and ADR-0008
| Topic | ADR-0010 / ADR-0008 | ADR-0011 (bridging) |
|---|---|---|
| Place of delivery | job `deploy` in GitHub Actions | the supervisor's cloud session, `deploy-local.sh` |
| Gate | `needs: quality-gate`, artifact `dist` from the same run | gate log per tree hash with checksum of `dist/`, same switches as CI; environment is not `ubuntu-latest` |
| Key | repository secret, only in the delivery step, never in the job with the development supply chain | separate key as a network secret of the environment; usable via the proxy by all processes of the environment (risk accepted, section 9) |
| Account ID | repository secret (masked) | non-secret environment variable of the cloud environment, not in the repository |
| Commit in the deployment | `--commit-hash "$GITHUB_SHA"` | `DEPLOY_COMMIT` (`git rev-parse HEAD`) |
| Production | automatically after the merge into `main` (Approval 2 = merge) | Approval 2 = merge **plus** explicit confirmation by the PO in the chat for exactly this commit |
| Preview | every push to every branch with a green check chain | only on the supervisor's instruction, the default is the working branch |
| Smoke test | against the deployment address from the Wrangler output | against the fixed alias address (network permission) |
| Project | B1, fallback B2 | unchanged; first upload (S2) is the B1 test |
| Hosting (ADR-0008) | Cloudflare Pages, `_headers`, addresses | unchanged |
| Wrangler | pinned exactly in `scripts/deploy/` with a lockfile | unchanged, the same installation |

## Consequences
- Release 2 can be tested on the usual preview address and delivered after the merge without waiting for GitHub. This only applies if the spike succeeds.
- Only a checked, pushed version is still delivered. The proofs (gate log, deployment with commit hash, smoke test) are in the pull request and in STATUS.md instead of in an Actions summary.
- Production only changes after an additional manual step by the PO (confirmation). Time can pass between merge and delivery; this is intended.
- For the duration of bridging, a higher supply chain risk applies than in ADR-0010 (section 9). It is limited by permissions, expiry date and duration.
- US-018 grows by about 0.5 to 1 agent day (AK-18 to AK-22) or by a small follow-up task. `deploy.sh` needs the extension `DEPLOY_COMMIT` and optional `GITHUB_*` outputs, which does no harm in the workflow either.
- New dependencies: none. Wrangler is already justified and pinned by ADR-0010. Tech radar unchanged.
- For the PO, there is a one-time effort of about 15 minutes: create the key, network secret, two environment variables, two hosts. At the end of bridging, the cleanup is added.
