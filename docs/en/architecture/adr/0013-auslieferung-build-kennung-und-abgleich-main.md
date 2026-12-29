# ADR-0013: Delivery of matching builds only – build ID and comparison with `main` from GitHub

> English version of [`docs/architecture/adr/0013-auslieferung-build-kennung-und-abgleich-main.md`](../../../architecture/adr/0013-auslieferung-build-kennung-und-abgleich-main.md). The German file is the source.

- **Status:** accepted (Approval 1 by the PO, 2026-12-28)
- **Date:** 2026-12-28
- **Reference:** US-023 (plan `docs/plan/US-023.md`), US-018, US-019, US-008; supplements ADR-0010 (sections “Wrangler options” and “Emergency path without Actions”) and ADR-0009 (list of files not precached); NFR-02; quality goals 1 (functional suitability), 2 (maintainability), 3 (security)

## Context
- When delivering 0.3.0 on 2026-12-28, `scripts/deploy/deploy.sh` first uploaded the old build 0.2.0 from the Mac. The script uploads whatever `dist/` exists and does not check which commit it belongs to. In addition, the local clone was behind GitHub because the mirror on the Mac arrives with a delay (about 20 to 40 minutes via GitHub → server → Mac).
- ADR-0010 assumes “what has been checked is what is delivered” and names as an emergency path a direct call `wrangler pages deploy` after `wrangler login`. This path bypasses every check.
- `deploy.sh` never builds itself (ADR-0010, PO decision on US-023). The check therefore has to start from the finished `dist/`.
- The version identifier of the service worker (`dist/sw.js`) is a hash over the precached files (ADR-0009). Every new file in this list that changes with each commit triggers an update notice with every commit (US-008). This must not happen (US-023/AK-9).
- Story, scripts, tests and manual are public. The address of the repository delivered from should therefore not be fixed anywhere in the repository.
- In GitHub Actions, the job `deploy` checks out the state itself and has no access for fetching later (`persist-credentials: false`).

## Options

### A. Where the build is bound to the commit
| Option | Advantages | Disadvantages |
|---|---|---|
| **A1: build ID in `dist/`, `deploy.sh` compares it with `git rev-parse HEAD`** | works on every path (Mac, Actions, cloud) because the ID travels with the artifact; no additional workflow step; cheap to test | a small build plugin and one additional delivered file |
| A2: `deploy.sh` builds itself before the upload | no outdated build possible | contradicts ADR-0010 (the checked artifact is delivered) and the PO decision; in Actions an unchecked rebuild would happen |
| A3: checksum log after a green check chain (like `gate.sh` in ADR-0011) | also binds to the green check chain | on the Mac the check chain is not green (known WebKit deviations, US-019); according to the story, a check chain before delivery is not part of US-023 |

### B. Form of the build ID
| Option | Advantages | Disadvantages |
|---|---|---|
| **B1: file `dist/build-id.json` with exactly `commit`, `version`, `dirty`** | machine-readable, checkable with Node without a dependency; not in the precache (one line in `precache.ts`); retrievable behind Access | one more file in `dist/` (under 120 bytes) |
| B2: meta tag or comment in `index.html` | no new file | `index.html` is precached: every ID changes the version in `sw.js` → update notice with every commit (violates AK-9) |
| B3: file next to `dist/` (e.g. `.build-id` in the project folder) | does not change `dist/` | does not travel with the Actions artifact `dist` (AK-5 requires no additional step); a file with a leading dot is omitted by `upload-artifact` by default |

### C. Comparison with `main` from GitHub (only production outside Actions)
| Option | Advantages | Disadvantages |
|---|---|---|
| **C1: `git ls-remote --exit-code "$DEPLOY_MAIN_URL" refs/heads/main`, comparison with `HEAD`** | queries GitHub afresh on every run; writes no reference, so a previously fetched state can never serve as a substitute; an error (no network, no access, branch missing) yields exit ≠ 0 | does not say whether `HEAD` is older or newer (the message names both commits; this is enough for AK-13) |
| C2: `git fetch origin main` and comparison with `origin/main` | familiar procedure | `origin` can be a delayed mirror – exactly the error of 2026-12-28 |
| C3: `git fetch <url> main`, comparison with `FETCH_HEAD` | also fetches the objects | `FETCH_HEAD` is a stored file; a wrongly handled failure would let an old state count |

### D. How `deploy.sh` knows the address of GitHub
| Option | Advantages | Disadvantages |
|---|---|---|
| **D1: environment variable `DEPLOY_MAIN_URL` on the Mac (e.g. permanently in `~/.zshrc`)** | same kind as all other inputs of `deploy.sh` (environment only, US-018); rule “configuration via environment variables” (CLAUDE.md); can be set in tests without touching the Git configuration; applies to every clone alike | has to be set up once; if it is missing, production aborts (intended) |
| D2: Git configuration in the clone (`git config deploy.mainUrl …`) | permanent per clone | with several clones (the reason for the story) necessary per clone; tests have to shield global and system configuration |
| D3: file in the project that is not checked in (e.g. `scripts/deploy/.local`) | permanent per clone | new convention, `.gitignore` to change, risk of checking it in by accident |
| D4: address fixed in the script | nothing to set up | repository address fixed in the code (PO requirement: no address in the code) |

## Decision
**A1 + B1 + C1 + D1.**

1. **Build ID.** `npm run build` writes `dist/build-id.json` with exactly three fields, fixed order, without a timestamp:
   `{"commit":"<40 Hex-Zeichen oder null>","version":"<package.json>","dirty":<true|false>}` (`<40 Hex-Zeichen oder null>` = 40 hex characters or null).
   - `commit` from `git rev-parse HEAD`. Without Git or without a repository, `commit` is `null` and `dirty` is `true`; the build succeeds (US-023/AK-8).
   - `dirty` is `true` if `git status --porcelain` is not empty or fails (when in doubt, “changed”).
   - The file is not in the precache (`precache.ts`, exclusion list from ADR-0009 extended by `build-id.json`). The version in `sw.js` therefore stays the same as long as no app file changes. The service worker always passes `/build-id.json` through to the network, also when it is opened directly in the browser (`classify` → `passthrough` as for `sw.js`; corrected after review, 2026-12-28).
   - Format and check are in a single module without dependencies (`scripts/deploy/build-id.mjs`), which the build plugin and `deploy.sh` share.
2. **Checks in `deploy.sh`** before every call of Wrangler, without an emergency exit:
   1. Git present and the working copy is a repository, otherwise abort.
   2. `HEAD` is a 40-character hash, otherwise abort (a failing check command never counts as passed, US-019).
   3. Build ID present and valid, `commit` not `null` and equal to `HEAD`, otherwise abort with a note `npm run build`.
   4. Changed working copy at delivery or `dirty` in the ID: production aborts, preview warns.
   5. **Outside Actions, production only:** `DEPLOY_MAIN_URL` must be set; `git ls-remote --exit-code` delivers the hash of `refs/heads/main`; it must equal `HEAD`. A release tag is not required.
   6. **In Actions** (`GITHUB_ACTIONS=true`): step 5 is omitted; instead `GITHUB_SHA` must equal `HEAD`. Checks 1 to 4 apply unchanged.
3. **Wrangler options (replaces the line in ADR-0010):** `--commit-hash` is always the checked `HEAD` (also without `GITHUB_SHA`). `--commit-dirty` is `false` if the ID and the working copy are unchanged, otherwise `true`.
4. **Emergency path without Actions (replaces the sentence in ADR-0010):** from the Mac only via `scripts/deploy/deploy.sh` with an account-bound key and account ID from the environment, step by step according to `docs/manual/auslieferung-mac.md`. A direct call of `wrangler pages deploy` or `wrangler login` is no longer documented.
5. **No address in the repository:** Code, tests and documentation name only the placeholder `git@github.com:<owner>/<repo>.git` for `DEPLOY_MAIN_URL`. The tests use temporary repositories with a local bare remote, never the network. The manual describes the variable as a one-time setup with the SSH address of the repository on GitHub and warns against entering a mirror or a local path. `deploy.sh` names the address used before the upload.

## Consequences
- An outdated or foreign build and an outdated clone no longer reach production. This covers the error of 2026-12-28 (quality goal 1).
- No new dependency, no additional workflow step, no change to `ci.yml` (quality goals 2 and 3). Only `git` and `node` are needed, both prerequisites anyway.
- Before delivering, every working copy needs `npm run build` on exactly the checked-out commit. After a commit without an app change (e.g. only `docs/`), a new build is necessary. It does not change `sw.js`, so no update notice appears.
- The existing tests of `deploy.sh` (US-018) will in future run in temporary repositories with a build ID.
- **Residual risks:**
  - `DEPLOY_MAIN_URL` can be set to a wrong source (e.g. the mirror). Countermeasures: manual, output of the address before the upload. A restriction to `github.com` is deliberately not built in. It would require a test bypass in the script, and according to the story there must be none.
  - Whoever sets `GITHUB_ACTIONS=true` on the Mac skips step 5. The build still has to match `HEAD` and `GITHUB_SHA`. The manual does not mention this.
  - A real bash 3.2 runs only on the Mac. Under Linux, stage 16 (compatibility) and the self-tests with a failing `git` check it; the manual test by the PO confirms it.
- **Cross-references (added 2026-12-28):** [ADR-0010](0010-auslieferung-per-github-actions.md) carries the note “supplemented by ADR-0013” in its header and a replacement remark each at the lines “Further Wrangler options” (section 1) and “Emergency path without Actions” (section 7). [ADR-0009](0009-offline-und-aktualisierung.md) names `build-id.json` in the exclusion list and in the section “Change (2026-12-28, ADR-0013, US-023)”. arc42 describes the procedure in section 7.2. Since the PO decision of 2026-12-28, US-018/AK-17 (3) describes the emergency path via `deploy.sh` according to `docs/manual/auslieferung-mac.md`.
