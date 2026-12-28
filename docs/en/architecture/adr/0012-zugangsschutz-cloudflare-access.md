# ADR-0012: Access protection via Cloudflare Access (login with a one-time code by email)

> English version of [`docs/architecture/adr/0012-zugangsschutz-cloudflare-access.md`](../../../architecture/adr/0012-zugangsschutz-cloudflare-access.md). The German file is the source.

- **Status:** accepted (Approval 1 PO, 2026-12-15: variant Z1; the link for the presentation is production). Still open with the PO: session duration, wording of the vision/GDPR, US-020 and its order relative to release 2, service token for the smoke test, team name
- **Date:** 2026-12-15
- **Note (2026-12-21):** The vision and F-03 were adjusted on 2026-12-21 (PO decision). The protection applies permanently, not only for the test phase and the presentation. The decision itself is unchanged.
- **Reference:** ADR-0008 (if accepted, replaces there the statement “publicly reachable” together with the consequence “preview addresses are public”), ADR-0009 (service worker, catalog offline), ADR-0010/ADR-0011 (delivery, smoke test), Vision (non-goal “user accounts, sign-in, personal data”; “GDPR not relevant”), F-03 (“no accounts”), NFR-08, NFR-10, NFR-12, NFR-13, quality goals 1 (functional suitability), 3 (security), reliability

Marking as in ADR-0010: **“to be checked”** marks statements about Cloudflare or iOS that could not be backed by a reachable source in this session (vendor documentation readable only via search results, `developers.cloudflare.com` not reachable from the session). They are clarified in the manual tests H1–H9 (section “Manual tests”); the result is added here.

## Context
- The app is on Cloudflare Pages, project `werkstoffkompass` (Direct Upload, delivered from the PO's Mac, see `docs/plan/STATUS.md`). Production `https://<projekt>.pages.dev`, previews `https://<branch>.<projekt>.pages.dev` (branch alias) and `https://<hash>.<projekt>.pages.dev` (per delivery). Today, everything is public (ADR-0008).
- **Occasion (PO, 2026-12-15):** presentation on Monday, 2026-12-21. The PO wants to send the link to the participants in advance. Strangers should not be able to use the app yet. Time and simplicity take precedence over a perfect permanent solution.
- **Answer from the PO (2026-12-15):** The participants' email addresses are known in advance. A policy “Allow – Emails” with a fixed list is therefore possible; a shared password is not necessary. The PO enters the addresses in the dashboard himself; they are **never** in the repository, in commits, plans or reports.
- What is wanted is Cloudflare Access (Zero Trust) with login via a one-time code by email (“One-time PIN”). As an alternative, the PO wants to know whether protection on his own Mac would be simpler.
- The app is a home screen web app with its own service worker (ADR-0009): navigations come **from the cache** (cache first), the catalog is loaded by the app itself via `fetch('./data/catalog.json', { cache: 'no-cache' })`, checked and stored in IndexedDB. This determines how a login in front of it behaves (section “Consequences for the app”).

## Options

| Option | Advantages | Disadvantages | Relation to quality goals |
|---|---|---|---|
| **Z1: Access for everything** (production and all previews), policy “Allow – Emails”, login “One-time PIN” | no code change, no delivery needed; set up in the dashboard in about 30 minutes; can be switched off again in one minute; Cloudflare checks before every file, nothing of the app can be retrieved without login; list of people can be changed at any time | email addresses must be known in advance (or a shared domain); login step with a switch to the mail app on the iPhone; an expired session is shown by the app today as “Offline” (story proposal US-020); email addresses are processed at Cloudflare (vision/GDPR, PO decision) | 3 security: good (no code of our own, vendor login); 1 functional suitability: smoke test needs adjustment; reliability: false “Offline” notice until US-020 |
| Z2: Access only for the previews (switch in the Pages project) | one click; manual tests on previews protected | **does not meet the goal:** production stays public, and it is exactly that link which goes to the participants | 3: gap exactly at the shared link |
| Z3: Access with bypass for static files (`/assets/*`, `/icons/*`, `/manifest.webmanifest`, `/sw.js`) | installation and update check conceivable without login | **little protective effect:** the entire app (JavaScript, user interface) can be retrieved without login; only the catalog (`/data/*`) would be protected, and that consists of public demo data. A bypass for `sw.js` is also of no use, because the new worker has to load `./` and the assets during installation. More rules = more sources of error | 3: weak; only as a stopgap for icon and manifest if H7 fails |
| Z4: Basic Auth via Pages Function (`functions/_middleware.ts`, one shared password as a Cloudflare environment variable) | shared password, no email list; no Zero Trust account | **production code and story needed** (function, tests, check chain, delivery) – tight until Monday; Basic Auth dialog in the home screen app and for requests by the service worker unreliable on iOS (**to be checked**); no lock against trying out passwords; a shared password gets passed on and can only be changed for everyone at once; from then on there is server code (vision: “no server”) | 3: medium (security code of our own); maintainability: new building block |
| Z5: Delivery from the PO's Mac with a web server of our own and a password | full control | see assessment below: **not simpler**, significantly more operating risk | 3 and reliability: worse than Z1 |
| Z6: Do nothing, just pass on the address | no effort | address can be passed on; does not fulfill the wish | – |

### Assessment of Z5: protection on the PO's Mac
Assessed honestly, this is **more work and more risk** than Z1:
- **Reachability from outside:** For the presentation (and during the entire time in which participants open the link), the Mac must be switched on, awake (switch off sleep mode), online and without an automatic restart due to updates. It can only be reached via port forwarding in the router (not possible at all with many connections without a public IPv4 of their own, then additionally dynamic DNS) or via a tunnel service.
- **HTTPS is mandatory:** Service worker and home screen app need HTTPS. A certificate (e.g. Let's Encrypt) needs a domain name of our own that points to the connection. A tunnel service brings HTTPS with it, but: Cloudflare's quick tunnel has a random, changing address and no protection; a fixed Cloudflare tunnel needs a domain of our own at Cloudflare – and then Access is the simplest protection anyway. Other tunnel providers mean another account and another piece of software on the Mac.
- **Equivalence:** The security headers from `public/_headers` (CSP, `no-cache` for `sw.js`, ADR-0008/0009) are not evaluated by a local web server; they would have to be rebuilt in its configuration. The address would be a new origin (separate home screen app, separate storage).
- **Effort until Monday:** realistically half a day to a full day of setup plus a test from outside (cellular), without a buffer for router or provider problems.
- **Operating risk during the presentation:** high. If power, the internet at home, the tunnel or sleep mode gets in the way, the app is gone for everyone; the upload bandwidth of the home connection limits many simultaneous first visits. On Cloudflare Pages, by contrast, a worldwide network serves the app, and the Mac plays no role.
- **Result:** rejected. The Mac remains the tool for **delivering** (as today), not for **serving users**.

### Who may enter: list, domain or shared password?
- **Access has no shared password.** Access is given to those who have an allowed email address and enter the code from that mailbox.
- **Rule “Emails”:** individual addresses; the PO needs the addresses beforehand. With an invited group, this is usually simple: in the invitation, ask for the address people want to sign in with. Adding more is possible at any time in one minute.
- **Rule “Emails ending in” (domain):** If all participants come from the same organization, its domain is enough (e.g. `@firma.example`). Then nobody has to be known individually; every person of this domain gets in. Both rules can be combined in one policy (one condition must apply).
- Do **not** choose “Everyone” with a one-time code: then everyone who has an email address gets in – that is no protection.
- **A shared password or secret link** is only available with code of our own (Z4) or as an “unguessable address” (security only through secrecy, passing it on cannot be controlled). Not recommended for Monday.
- **Result for Monday:** Since the PO knows the addresses, the fixed list (“Emails”) applies. The domain rule remains a later possibility and is not needed for Monday.

## Decision (proposed)
**Z1: Cloudflare Access for production and all previews**, one Access application, policy “Allow” with the rule “Emails” and the fixed list of participants (addresses only in the dashboard, never in the repository), login method exclusively “One-time PIN”. This is at the same time the **solution for Monday** and the **foundation of the permanent solution**; the permanent solution only adds adjustments in the app and smoke test (section “Path to the permanent solution”). Z2 does not meet the goal, Z3 hardly protects, Z4 and Z5 cost more time until Monday and carry more risk.

### 1. What is protected and how
| Address | Protection | Setup |
|---|---|---|
| `<projekt>.pages.dev` (production) | Access | **not** covered by the Pages switch (vendor documentation “Preview deployments”: the switch only protects previews, not the `*.pages.dev` domain). The Access application created by the switch is extended by the domain `<projekt>.pages.dev` (without a wildcard). Exact procedure **to be checked**: older vendor documentation (“Known issues”) describes deleting the wildcard `*` from the “Subdomain” field in the application (then only production is protected) and afterwards setting the switch in the Pages project again; label “Manage” or “Edit” depending on the version. Goal in both cases: **one** application with two destinations `<projekt>.pages.dev` and `*.<projekt>.pages.dev`, or two applications with the same policy |
| `*.<projekt>.pages.dev` (branch alias and hash addresses) | Access | Pages project › Settings › “Access policy” / “Enable access policy” (label **to be checked**, the documentation names “Settings › General” and “Settings”). In the process, Cloudflare creates an Access application for `*.<projekt>.pages.dev`; its default policy allows “members of the Cloudflare account” and must be switched to the email list |

**Gaps:**
- Hash addresses (`<hash>.<projekt>.pages.dev`) fall under the wildcard `*.` – the vendor documentation explicitly names “every other randomly generated preview link”. A gap only arises if only production is protected (wildcard deleted, switch not set again). Manual test H2 checks production, alias **and** an old hash address.
- There are no multi-level branch aliases (branch names become one level `claude-modest-allen-r07zk8`); so `*.` covers all of them (**to be checked** via H2).
- The upload via Wrangler (Cloudflare API) is not affected and does not change the protection; a new preview is protected immediately (H2).
- A later domain of our own needs its own Access application; according to the vendor documentation, a custom domain cannot be added as long as an Access policy is already active on it (observe the order).

### 2. Who may enter and for how long
- Policy “Allow”, rule “Emails” with the addresses that the PO determines and enters in the dashboard himself (not in the repository). No domain rule for Monday. Login method only “One-time PIN”, switch on “Instant Auth” or “skip identity provider selection” in the application (one selection page less, label **to be checked**).
- **Session duration of the application: 1 month** (largest value offered, choice of 15 min to 1 month **to be checked**), global session duration of the organization also 1 month. Reason: The protection is meant to keep strangers out, not to protect secrets (public demo data); every login on the iPhone costs a switch to the mail app; every expired session produces a false “Offline” notice until story US-020 (section 3). A shorter duration brings hardly any security here, but noticeably more friction.
- **Withdrawal:** Removing an address from the policy prevents new logins; an existing session continues until its end, unless the PO revokes it (Zero Trust › Users › revoke sessions, **to be checked**).

### 3. Consequences for the app on the iPhone (core)
**How often does the login appear?** In the browser (Safari) on first opening and after that at most once a month. In the **home screen app**, additionally once after adding it, because it has its own cookie storage (whether iOS takes over cookies from Safari when adding it: **to be checked**, H4). After that, you **practically never** see the login in the home screen app – and that is the actual problem (see “Session expiry”).

**Login in home screen mode:** When the app is called without a valid session, Access redirects via 302 to `https://<team>.cloudflareaccess.com/…` and, after the code, back to the app (cookie `CF_Authorization` per hostname). In a standalone web app, iOS shows a foreign page that is navigated to by redirect inside the app with a browser bar and returns to app mode after the redirect back (**to be checked**, H5). Risk: When switching to the mail app to read the code, iOS can reload the home screen app and lose the login step (**to be checked**, H5). Way out: code via copy/paste or via the keyboard's automatic suggestion (**to be checked**). For Monday, therefore recommend: **open in Safari**, home screen optional.

**Installation, manifest, icons, `sw.js`:** The page is only visible after login; “Zum Home-Bildschirm” (Add to Home Screen) loads `manifest.webmanifest` and `apple-touch-icon` from the same origin with the cookies of this Safari session (`<link rel="manifest">` without `crossorigin`, same origin → cookies are sent along, **to be checked**, H7). If this fails (gray substitute icon, wrong name), the limited stopgap is a bypass only for `/manifest.webmanifest` and `/icons/*` (contains no content). The service worker is registered after login from the same session; `cache.addAll` in `install` loads with cookies (same origin).

**Session expiry when starting without or with a network** (code read: `src/sw/strategy.ts`, `src/sw/sw.ts`, `src/platform/serviceWorker.ts`, `src/catalog/httpCatalogRepository.ts`, `src/catalog/offlineCatalogRepository.ts`, `src/app/catalog/CatalogProvider.tsx`):

| Process | Behavior today with an expired session | Consequence |
|---|---|---|
| Start of the app (navigation) | service worker answers **from the cache** (`classify` → `shell`), Access is not asked | app starts normally, offline and online. **No login notice** |
| Catalog from IndexedDB | local, without a network | stored catalog is shown (NFR-12 stays fulfilled) |
| Update check `sw.js` (browser on navigation, `checkForUpdate()` when coming to the foreground) | Access answers with 302 to a foreign origin; service worker scripts must not be redirected → update fails (according to the specification; iOS **to be checked**, H6). `checkForUpdate` silently catches the error | **new app versions do not arrive**, no notice |
| Catalog background check `check()` | `fetch` follows the 302 to `<team>.cloudflareaccess.com`; this fails because of CSP `connect-src 'self'` or missing CORS → `TypeError` → `CatalogLoadError('network')` → `CheckOutcome 'offline'` | **false notice “Offline”**, although there is a network |
| Variant: Access answers `fetch` with 401/403 instead of 302 (**to be checked**, H6) | `CatalogLoadError('http')` → `'failed'` | notice “Fehler beim Aktualisieren” (Error while updating), also misleading |
| Variant: login page arrives with 200 as HTML | `JSON.parse` fails → `'format'` → `'failed'` | as above |
| First start without a stored catalog (storage deleted by iOS, but shell in the cache) | `open()` throws `network` | error message “keine Verbindung” (no connection) (US-001 AK-5), although there is a network; “Erneut versuchen” (Try again) does not help |

- **Offline data is safe:** Only a completely read text that passes `parseCatalog` is stored (`OfflineFirstCatalogRepository.check()` writes only after that, NFR-13). A login page, a redirect or a 401 can never overwrite or damage the stored catalog. Proven by the code; a test with an HTML response is included in the story proposal.
- **Risk:** With a service worker, the session expires **unnoticed**. The app then stays on the old app and catalog version and reports “Offline”. Only when the cache is missing (iOS cleans up, app added again) does the login appear. With a session duration of 1 month, this affects at most devices that have not signed in again for a month – uncritical for Monday, to be fixed in the long run.
- **Release 0.1.0** (production today, without a service worker) does not have the problem: every navigation goes to the network, Access shows the login. The problem arises with release 2 in production.

**Story proposal US-020 “Detect sign-in required”** (after acceptance of this ADR, create as a story with AKs, size S–M, `fullstack-dev`):
- `src/catalog/httpCatalogRepository.ts`: load the catalog with `redirect: 'manual'`; response `type === 'opaqueredirect'`, status 401/403 or `Content-Type` `text/html` → new error type `CatalogLoadError('auth')`. Never stored (as today).
- `src/catalog/offlineCatalogRepository.ts`: extend `CheckOutcome` by `{ kind: 'auth' }`; `open()` without storage throws `auth`.
- `src/app/catalog/`: `SyncStatus` plus `'auth'`; notice “Anmeldung nötig” (Sign-in required) with the button “Anmelden” (Sign in) instead of “Offline” (texts via the catalogs DE/FR, ADR-0003); first-start error message with “Anmelden” instead of “Erneut versuchen”.
- The button navigates to an address that the service worker does **not** answer from the cache (e.g. `./login.html`, as `passthrough` in `classify` and excluded from the precache list), so that the navigation reaches Access; after loading successfully, the page redirects back via `location.replace('./')`. Alternative **to be checked**: a login endpoint of Access on our own domain (`/cdn-cgi/access/login`).
- `src/platform/serviceWorker.ts`: unchanged; the app update comes by itself after signing in again.
- Tests: unit (all three response types → `auth`, stored version unchanged), E2E with the controllable test server (302 to a foreign origin, 401, HTML 200) in Chromium and WebKit; manual test H8.

### 4. ADR-0008, vision, NFR, quality goals
- **Contradiction that the PO must decide:**
  - ADR-0008: “Publicly reachable”. If this ADR is accepted, it replaces **this part** of ADR-0008 (consequence “publicly reachable … preview addresses public” and `docs/manual/hosting-cloudflare.md` section 6). Hosting, headers and cache rules of ADR-0008 stay. A further ADR is not necessary; ADR-0008 gets the note “Access: supplemented by ADR-0012”.
  - Vision, non-goals: “user accounts, sign-in, personal data”. Access is a **sign-in in front of the app**, not an account **in** the app; the app itself stays without accounts and stores nothing personal. It is a sign-in nonetheless. Proposal: make the non-goal more precise as “user accounts and sign-in **in the app**, personal data in the app” and add the constraint “Access during the test phase via Cloudflare Access (ADR-0012)”.
  - Vision, legal: “GDPR not relevant because no personal data is processed” and F-03 “no accounts”: With Access, Cloudflare processes email addresses and sign-in logs (personal data) on behalf of the PO. The statement is then no longer correct. Whether a notice to the participants and Cloudflare's data processing agreement are sufficient for this is a question for the PO (no legal advice by the team). NFR-04 (data protection) had been deleted; reinstate if necessary.
- Quality goal 3 (security): improved (no unwanted access), no new dependency, no security code of our own. Reliability: until US-020, a false “Offline” notice after session expiry; NFR-13 stays fulfilled.

### 5. Costs and consequences for delivery and tests
- **Costs:** Zero Trust Free plan, free of charge for up to 50 users (**to be checked**, also whether a payment method must be stored during setup). Every person who signs in occupies a seat; with more than 50 participants, the Free plan is not enough (seats can be released again after the presentation, **to be checked**).
- **Team name:** The login page runs under `<team>.cloudflareaccess.com` and is visible to everyone; choose a neutral name that fits the app.
- **Delivery (Wrangler Direct Upload from the Mac, later Actions):** unchanged. Wrangler talks to the Cloudflare API, not to the protected address.
- **Smoke test `scripts/deploy/smoke.sh`:** fails against a protected address (status 302 instead of 200). Assessment:
  - **Service token (recommended):** Create a service token in Zero Trust, and in the Access application a second policy “Service Auth” only for this token. If set, `smoke.sh` sends the headers `CF-Access-Client-Id` and `CF-Access-Client-Secret` from environment variables (e.g. `SMOKE_ACCESS_CLIENT_ID`, `SMOKE_ACCESS_CLIENT_SECRET`; on the Mac from the keychain, in Actions as a secret, never in the repository; `.env.example` only with placeholders). Limit the validity of the token (choice **to be checked**), expiry date in `docs/manual/hosting-cloudflare.md`. The change to `smoke.sh` is a task in US-020 or a small story of its own.
  - Bypass only for the checked paths (`/`, `/sw.js`, `/data/catalog.json`): rejected, that would be the whole app without protection.
  - Until then: After a delivery, the PO checks the address in the signed-in browser; the smoke test is skipped and this is noted in the delivery report.
- **E2E tests:** run locally against our own test server (`playwright.config.ts`, `baseURL` localhost) and are **unchanged**. New E2E cases for “Anmeldung nötig” come with US-020.
- **Manual tests on the preview:** Before every manual test, sign in once in Safari and in the home screen app of the preview. Every hash address is a hostname of its own with its own cookie; thanks to the global session, the second login should work without a new code (**to be checked**, H3). Offline manual tests (airplane mode) are not affected as long as the session is valid.

### 6. Path until Monday and path to the permanent solution
**Until Monday (dashboard only, no code, no delivery):**
1. PO decides this ADR (at least Z1, session duration, vision/GDPR question). He already has the participants' email addresses; he enters them in the dashboard himself.
2. PO sets things up according to the instructions below, first only the previews, checks H1–H3 with his own address; then production.
3. Send the invitation with the link and a short note: “When you open it for the first time, the page asks for your email address and sends a code. Please open it once before the meeting.” This way, code emails do not first arrive during the presentation (spam folder, delay).
4. On the day: the PO's device is signed in beforehand. **Emergency:** If the login does not work for participants, the PO can deactivate the application for production in about one minute or remove the production domain from the application; the app is then public again as it is today (time until effective **to be checked**).

**After that (permanent solution):** US-020 “Detect sign-in required” including the service token for the smoke test; adjust the vision and F-03 according to the PO's decision; add a reference to ADR-0008; update `docs/manual/hosting-cloudflare.md` section 6 and `docs/manual/bedienung.md` (login step); extend the arc42 deployment view (Access in front of Pages). Release 2 with the service worker goes to production only after US-020, or deliberately with the known limitation stated in the release notes (PO decision).

## Consequences
- Strangers reach neither production nor previews; participants sign in once with an email code. No code and no dependency are added; the protection can be switched on and off without a delivery.
- The PO manages a list of email addresses at Cloudflare; personal data is thus processed (vision/GDPR, PO decision).
- With the service worker (release 2), an expired session runs out unnoticed: no app updates, false “Offline” notice, but the stored catalog stays intact. Fixed by US-020.
- The smoke test needs a service token (new secret outside the repository) or is dropped until then.
- A later public release is one click (delete the application); the app stays hosting-neutral.

## Manual tests (before and after setup)
| No. | Check | clarifies |
|---|---|---|
| H1 | Private Safari window (Mac or iPhone), open production → login page; address **not** on the list → no access; address on the list → code arrives, app appears | policy, One-time PIN |
| H2 | The same with branch alias `<branch>.<projekt>.pages.dev` and an **old hash address** from the deployment list; then `curl -I` on all three addresses and on `/data/catalog.json` → 302 to `*.cloudflareaccess.com`, never 200 | gaps, type of response |
| H3 | After login on production, open the preview: new code needed or not? | global session |
| H4 | iPhone: sign in in Safari, then “Zum Home-Bildschirm”, start the home screen app: new login needed? | cookie storage of the home screen app |
| H5 | Login in the home screen app: redirect, switch to the mail app for the code, back, enter the code → app in full-screen mode? | standalone login |
| H6 | Simulate an expired session (Access › revoke sessions or briefly set the application to 15 min), start the home screen app with a network: does it start from the cache? Notice “Offline”? Does a new version arrive? | section 3, type of response for `fetch` |
| H7 | Icon and name of the home screen app correct after installation behind Access? | manifest and icons |
| H8 | (after US-020) like H6: notice “Anmeldung nötig”, “Anmelden” leads to the login and back, then current version | US-020 |
| H9 | Emergency shutdown: remove the production domain → public after how many seconds? Add it again | fallback on Monday |

## Results of the setup (2026-12-15)
- Set up by the PO: Zero Trust with One-time PIN already existed. The Pages switch “Access policy” created the application “werkstoffkompass - Cloudflare Pages”. The policy was switched to the email list. Production was added as a **second public hostname in the same application** (subdomain empty, domain `<projekt>.pages.dev`). The interface allows up to 50 destinations per application, which confirms the path from step E.
- **H1 (partly):** Sign-in with an email code on the preview on the iPhone successful. Counter-check with an address that is not on the list: open.
- **H2:** Without sign-in, production, the branch alias and an old hash address as well as `/data/catalog.json` and `/manifest.webmanifest` of production answer with 302 to `<team>.cloudflareaccess.com/cdn-cgi/access/login/<host>`. Checked via `curl` from the working environment.
- **H3:** After signing in on the preview, the iPhone opened production without a new code (global session). Observation by the PO; the sequence via the redirect is plausible but not proven individually.
- **H9:** After removing the production destination, production was public again on the first request (200), a few seconds after saving. The preview stayed protected. After adding it again, production was protected again on the first request (302).
- **H7 (2026-12-16):** When adding the app to the home screen, iOS showed a substitute icon (letter “W” from the short name), because `/icons/apple-touch-icon-180.png` and `/manifest.webmanifest` answered without sign-in with 302 to the sign-in page. Remedy as provided for above: bypass only for `/icons/*` and `/manifest.webmanifest` (Access “Public path overrides”), approved by the PO on 2026-12-16 as an exception to the lock. Set up and checked on 2026-12-16 (production and previews): `/icons/*` and `/manifest.webmanifest` answer without sign-in with 200; `/`, `/index.html`, `/data/catalog.json`, `/sw.js` and path tricks such as `/icons/../index.html` still with 302.
- Open: H1 counter-check, H4–H6 (home screen app), confirm the session duration of the application.

## Steps for the PO in the Cloudflare dashboard (approved on 2026-12-15)

> **Approved on 2026-12-15.** For the state of the setup, see `docs/plan/STATUS.md`. Menu names may differ (Cloudflare changes them often); in that case, look for the item with the same meaning. Duration: about 30 minutes.

**A. Activate Zero Trust once**
1. Sign in at https://dash.cloudflare.com.
2. Open “Zero Trust” on the left. The first time, Cloudflare asks for a **team name**: choose a neutral name, it appears in the login address `<team>.cloudflareaccess.com`.
3. Choose the free plan (“Free”). If you are asked for a payment method: this is sometimes the case with the Free plan (to be checked); there are no costs for up to 50 people.
4. Under Settings › Authentication, check that “One-time PIN” is available as a login method (otherwise “Add” › “One-time PIN”). Do not add any other method.
5. Under Settings › Authentication, set the global session duration to **1 month**.

**B. Protect the previews**
1. Back in the normal dashboard: Workers & Pages › project `werkstoffkompass` › Settings.
2. Switch on “Access policy” or “Enable access policy”. In the process, Cloudflare creates an Access application.
3. Click “Manage” or “Edit” next to this setting; you land in Zero Trust at the new application.

**C. Who may enter**
1. In the application, open the “Policies” tab and edit the existing policy (or create a new one): action **Allow**, name e.g. “Eingeladene” (invited people).
2. Rule “Include” › “Emails” and enter the email addresses: your own first, then those of the participants. Enter the addresses only here, do not send them to the team. Do **not** choose “Everyone”.
3. Remove other rules (e.g. “members of the account”) from the policy.
4. Under “Login methods”, tick only “One-time PIN” and switch on “Instant Auth” (skip the selection page).
5. Session duration of the application (“Session Duration”) to **1 month**.
6. Save.

**D. Test with the preview** (H1–H3 with your address)
1. On the iPhone, open a private Safari window, enter the preview address.
2. A Cloudflare page appears: enter your email address, type in the code from the email → the app appears.
3. With an address that is not on the list: no access.

**E. Protect production**
1. In Zero Trust › Access › Applications, open the application and choose “Edit”.
2. Under the destinations or “Application domain”, add a second destination: subdomain `werkstoffkompass`, domain `pages.dev`, **without** `*`. If there is no “Add”, follow the vendor instructions: delete the `*` in the “Subdomain” field, save (change the name of the application if an error message appears), then set the switch from step B again and repeat step C for the new application.
3. Save. Open `https://<projekt>.pages.dev` in the private window: the login page must appear.
4. Let the supervisor know; they enter the results of H1–H9 here and in `docs/plan/STATUS.md`.

**F. Emergency on the day of the presentation**
1. Zero Trust › Access › Applications › the application › Edit › remove the destination `<projekt>.pages.dev` and save. Production is then public again as it is today.
2. Add it again after the presentation.

**G. Adding or removing people later**
- Edit the policy (step C), add or remove the address, save. If someone who is removed is still signed in: revoke the session in Zero Trust under Users (to be checked).
