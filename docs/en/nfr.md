# Non-functional requirements

> English version of [`docs/nfr.md`](../nfr.md). The German file is the source.

Every NFR must be **measurable**. The architect derives checks in `scripts/check.d/` from them.

PO decision (2026-12-09): The template NFR NFR-01 (API response times) is dropped because there is no server of our own. The ID is not reassigned. NFR-04 (privacy) was also dropped, but applies again from 2026-12-21 (PO decision, 2026-12-21) because the access protection (ADR-0012) processes email addresses and access data.

| ID | Category | Requirement | Measurement / evidence |
|---|---|---|---|
| NFR-02 | Security | No known vulnerabilities with severity high/critical in dependencies | dependency scan in CI |
| NFR-03 | Accessibility | WCAG 2.2 AA for all user interfaces (including page title per view, 2.4.2, and language of parts, 3.1.2); touch targets at least 44 × 44 CSS pixels; text contrast at least 4.5:1 | automated a11y test (axe, including `document-title`) + review |
| NFR-04 | Privacy | The app does not store or transmit any personal data (no tracking, no analytics, no cookies set by the app, no third-party scripts). Personal data (email addresses of the invited people, access logs) is processed exclusively in the hosting provider's access protection; the scope is described in the privacy information (PO decision, 2026-12-21). | Partly checked: Content Security Policy `default-src 'self'` (no `connect-src` and no `script-src` for third-party hosts) in `vite.config.ts` and `public/_headers`; stage 40 (`scripts/check.d/40-build-size.sh`) checks that the header CSP and the meta CSP match; guard G2 (stage 15) limits network access to `src/catalog/`; guard G6 forbids `eval`/`innerHTML`. Open (check missing): script that rules out third-party hosts in the CSP and in `dist/`, check for tracking/analytics dependencies, check “no cookies set by the app”, manual test of the privacy information. |
| NFR-05 | Efficiency / loading time | First load of the app including the catalog on an iPhone over simulated 4G (1.6 Mbit/s, 150 ms latency) in at most 3 s until the list is visible; delivered files (from release 2 including the service worker) at most 500 KB compressed | Lighthouse in CI or size check in `scripts/check.d/` |
| NFR-06 | Efficiency / response time | With 60 materials, search and filters update the list at most 100 ms after the input | component test with time measurement |
| NFR-07 | Usability / touch | All controls at least 44 × 44 CSS pixels, spacing at least 8 px | a11y test (geometry check) |
| NFR-08 | Portability | Runs on iOS Safari in the current and the previous major version, as a home screen app and in the browser; viewport 320–430 px | E2E test (WebKit, viewport matrix) |
| NFR-09 | Usability / language | All user interface texts and catalog texts (groups, element names) are completely available in DE and FR; the French texts count as checked only after a documented subject-matter check by a human (status `released`, US-013) | check script for completeness of keys (US-004 AK-6); approval note with version hash (US-012, US-013) |
| NFR-10 | Reliability | If the catalog cannot be loaded and there is no saved version (from release 2, F-03), an error message with the option to try again appears within 10 s (no endless loading state) | test with simulated network error and timeout, without a saved version |
| NFR-11 | Maintainability / extensibility | A further language can be added through additional translation files alone; the catalog format has a version field | test with a dummy language; schema check; the check chain aborts if the runtime does not know any formatting rules for a registered language (US-004/AK-11) |

## Additions for release 2 (PO decision, 2026-12-09)

The thresholds adopt existing values (3 s, 10 s, 500 KB); no new numbers were invented.

| ID | Category | Requirement | Measurement / evidence |
|---|---|---|---|
| NFR-12 | Reliability / offline | After one successful load with a network connection, the app starts without a network (airplane mode) and shows the list in at most 3 s; all functions of the features F-01, F-02 and F-04 are available; the saved volume (app and catalog) stays within the size budget of NFR-05 | E2E test with a blocked network (Chromium and, as far as possible, WebKit); manual test on the iPhone in airplane mode |
| NFR-13 | Reliability / data integrity | A new catalog version replaces the saved one only if it has been loaded completely and checked without errors (all or nothing); a failed or aborted load never changes the saved version or the displayed version | unit and E2E tests with an aborted request, HTTP error, invalid catalog (`invalid-*.json`) |
| NFR-14 | Maintainability / data quality | The runtime check of the catalog (`parseCatalog`) applies the same data rules as the check chain (stage 26): valid references, uniqueness, value ranges | shared fixtures `invalid-*.json` that both checks must reject (US-015 AK-9) |
