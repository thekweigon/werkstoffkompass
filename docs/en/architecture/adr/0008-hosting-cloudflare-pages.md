# ADR-0008: Hosting on Cloudflare Pages

> English version of [`docs/architecture/adr/0008-hosting-cloudflare-pages.md`](../../../architecture/adr/0008-hosting-cloudflare-pages.md). The German file is the source.

- **Status:** accepted (PO decision, 2026-12-09) · Delivery path: replaced by [ADR-0010](0010-auslieferung-per-github-actions.md) (accepted, Approval 1 PO, 2026-12-10) · Access: “publicly reachable” superseded by [ADR-0012](0012-zugangsschutz-cloudflare-access.md) (accepted 2026-12-15)
- **Date:** 2026-12-09
- **Reference:** NFR-05, NFR-08, ADR-0001 (static web app), ADR-0004 (hash routing), ADR-0006 (check chain), quality goal 3 (security)

## Context
The app is a purely static web app (`dist/` from `vite build`, ADR-0001) and needs HTTPS so that it works as a home screen app on the iPhone. The repository is private and stays private. The app should be **publicly** reachable, at no cost, without a domain of our own. Thanks to hash routing (ADR-0004), no server fallback rule is needed.

## Options
| Option | Advantages | Disadvantages |
|---|---|---|
| **A: Cloudflare Pages** (`*.pages.dev`) | free of charge; builds directly from the private GitHub repository; preview address per pull request; our own HTTP headers via `_headers` (CSP, cache); rollback with one click; worldwide CDN | another account (Cloudflare); preview addresses are also public |
| B: Netlify | similar to A (`_headers`, previews) | free allowance of build minutes/bandwidth tighter; otherwise equivalent |
| C: GitHub Pages | no additional account | costs money for a private repository (Pro/Team); no HTTP headers of our own (CSP only via meta, no `frame-ancestors`); no preview per PR |
| D: Server of our own | full control | operation, updates, TLS certificates, costs – out of proportion for a static app |

## Decision
Option A, decision by the PO on 2026-12-09. Cloudflare builds from the repository itself (Git integration); the GitHub Actions CI remains the quality gate and does not deploy. No secret needed in the repository or in CI.

**Settings in the Cloudflare project** (Workers & Pages → Pages → connect to Git):

| Setting | Value |
|---|---|
| Framework preset | `None` (set values explicitly) |
| Build command | `npm run build` |
| Output folder | `dist` |
| Root directory | empty (repository root) |
| Production branch | `main` (release PR is merged into `main` after Approval 2) |
| Preview deployments | all non-production branches (preview address per PR) |
| Node version | via `.nvmrc` (`22`); additionally environment variable `NODE_VERSION=22` in production and preview |
| Further environment variables | none (`VITE_CATALOG_URL` stays empty → `./data/catalog.json`) |

Cloudflare installs dependencies itself from `package-lock.json`.

## Consequences
- **Access: supplemented by ADR-0012** (access protection, permanent; the following statement “public” no longer applies). **Publicly reachable** at `https://<projekt>.pages.dev`; the preview addresses (`https://<hash>.<projekt>.pages.dev`) are public too. There is no personal data and there are no secrets; this is acceptable.
- **Security headers** in `public/_headers` (copied to `dist/` by Vite): CSP as an HTTP header (meta CSP from `vite.config.ts` plus `object-src 'none'`, `form-action 'self'`, `frame-ancestors 'none'`, which only works as a header), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy: same-origin`, restrictive `Permissions-Policy`. Stage 40 checks that `dist/_headers` exists and that the CSP header begins with the meta CSP (no drifting apart). HSTS is already provided for `*.pages.dev` by the HSTS preload list of the domain `.dev`.
- **Cache:** `assets/*` (hashed) one year `immutable`; `/`, `index.html`, `manifest.webmanifest` and `data/*` `no-cache` – new releases and catalog changes arrive the next time the app is opened; icons one day.
- **Later device functions** (ADR-0005, e.g. camera) or a catalog on a foreign origin (`VITE_CATALOG_URL`, ADR-0002) require an adjustment of `Permissions-Policy` or `connect-src` in `public/_headers` and the meta CSP.
- **Node version:** `.nvmrc` (`22`) applies to Cloudflare and CI (`actions/setup-node` with `node-version-file`), matching the local Node 22.
- **Rollback:** in the Cloudflare dashboard under Deployments, select “Rollback” for an earlier production deployment; alternatively a revert PR to `main`.
- Switching the host stays cheap: `dist/` is hosting-neutral (relative paths, hash routing); only `public/_headers` is specific to Cloudflare/Netlify.

## Change in release 2 (accepted, Approval 1 PO, 2026-12-10)
- `public/_headers` gets the block `/sw.js` with `Cache-Control: no-cache`; the CSP (meta in `vite.config.ts` and header) explicitly gets `worker-src 'self'` (ADR-0009, US-005 AK-7). Stage 40 checks both as soon as `dist/sw.js` exists.
- Cloudflare redirects `/index.html` to `/`; the service worker therefore precaches `./` instead of `./index.html`.
- Every preview address is an origin of its own with its own service worker and its own storage; manual tests on a preview do not affect production. For offline manual tests, the preview must be opened once with a network connection.
- From US-017 on, CI (`.github/workflows/`) refers to actions only by full commit SHA with a version comment (supply chain, quality goal 3); updated manually per release (see ADR-0006, addition for release 2).
