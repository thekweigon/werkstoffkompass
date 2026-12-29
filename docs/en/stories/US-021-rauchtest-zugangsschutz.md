---
id: US-021
titel: Smoke test behind access protection
feature: F-05
prioritaet: soll
status: zurueckgestellt
nfr: [NFR-08]
---

# US-021: Smoke test behind access protection

> English version of [`docs/stories/US-021-rauchtest-zugangsschutz.md`](../../stories/US-021-rauchtest-zugangsschutz.md). The German file is the source.

**As a** PO and operator, **I want** the smoke test after a delivery to also be able to check the address protected by the access protection (ADR-0012) **so that** the delivery is still confirmed automatically without leaving the app unprotected.

Reference: ADR-0012 section 5 (service token), US-018 (AK-5, AK-6 of the smoke test), NFR-08 (headers and `sw.js` of the delivery).

## Acceptance criteria
- **AK-1:** **Given** both environment variables for the service token are set (names e.g. `SMOKE_ACCESS_CLIENT_ID`, `SMOKE_ACCESS_CLIENT_SECRET`), **when** `scripts/deploy/smoke.sh <adresse>` runs, **then** every request sends the headers `CF-Access-Client-Id` and `CF-Access-Client-Secret`, and the checks from US-018 AK-5 apply unchanged.
- **AK-2:** **Given** the variables are not set, **when** the smoke test runs, **then** it behaves as before this story (no additional headers; US-018 AK-5 and AK-6 stay green).
- **AK-3:** **Given** the credentials are never in the repository, **when** the check chain runs, **then** `.env.example` contains only placeholders for both variables, and the search for secret patterns in checked-in files stays green.
- **AK-4:** **Given** variables that are set, **when** the smoke test outputs messages or logs (also in case of errors), **then** the value of `CF-Access-Client-Secret` or the client ID never appears.
- **AK-5:** **Given** only one of the two variables is set, **when** the smoke test starts, **then** it aborts with exit code ≠ 0 and a message that names the missing variable (never a value).
- **AK-6:** **Given** the address responds to the request with a token with a redirect to the sign-in page or with 401/403 (token expired or without a policy), **when** the smoke test runs, **then** it ends with exit code ≠ 0 and states that the access protection rejected the request.

Evidence for all AKs: self-test under `scripts/deploy/` against the local test server (with and without token headers, with redirect, 401/403), test names `US-021/AK-n`.

## Notes / open questions
- PO decision (2026-12-15): The smoke test part is a separate story (split off from US-020).
- Dependency: US-018 (smoke test `smoke.sh`).
- Freeze until Monday 2026-12-21, 13:00 (PO decision 2026-12-15): no delivery to production, no change to Cloudflare. The service token is created only after that. Implementation and self-test run locally before then; the first run against the real address follows after the token has been created.
- The expiration date of the token and its rotation belong in `docs/manual/hosting-cloudflare.md` once it has been created (ADR-0012 section 5).
- Until the token exists, the PO checks the address in the signed-in browser and notes this in the delivery report (ADR-0012).
- PO decision (2026-12-15): AK-5 and AK-6 adopted.
- INVEST: independent of the app (only `scripts/deploy/`), small; size S.
- **Project closure (PO decision, 2026-12-29):** The Material Compass is not developed any further and remains only the companion repository to the book. The story is not implemented any further; status `zurueckgestellt` (deferred).
