# Set up hosting on Cloudflare Pages

> English version of [`docs/manual/hosting-cloudflare.md`](../../manual/hosting-cloudflare.md). The German file is the source.

> **Project closure (2026-12-29):** Nothing is delivered any more; production stays frozen on release 0.3.0. This guide is kept as documentation of the final state.

For Klaus (product owner). Duration: about 15 minutes, one time only. Basis: ADR-0008. Cloudflare builds the app itself from the GitHub repository and publishes it at `https://<projekt>.pages.dev`. Cost: none.

Note: Cloudflare occasionally changes menu names and layout. The names below come from ADR-0008 and were not checked against your account. If they differ, look for the item with the same meaning.

**Delivering:** Today the app is delivered by direct upload, no longer built from GitHub by Cloudflare; how to do that is described in [Delivery from the Mac](auslieferung-mac.md). Sections 2 and 3 below describe the earlier Git connection.

**Access:** Production and previews are permanently protected by Cloudflare Access (ADR-0012, PO decision, 2026-12-21); only invited people reach the app, see the section “Privacy, invitations and access logs”.

**Live status release 0.1.0:** The project is called `werkstoffkompass` and is a **Pages** project (not a Worker).
- Production: https://<projekt>.pages.dev
- Branch preview: `https://<branch>.<projekt>.pages.dev` (read the exact address per branch in the dashboard under Deployments)

## 1. Create an account
1. Open https://dash.cloudflare.com/sign-up.
2. Register with email and password and confirm the email.
3. You do not need your own domain; if you are asked about it, skip it.

## 2. Connect the Pages project to Git
1. In the dashboard: Workers & Pages.
2. Create a new project, choose Pages and the “connect to Git” option (“Connect to Git”).
   **Caution:** The default wizard (“Create application”) creates a **Worker** project and suggests `npx wrangler deploy` as the deploy command. That is the wrong type. Instead, choose the “Pages” tab or “Import an existing Git repository”. A Worker project cannot be converted into a Pages project; delete it and create a new Pages project.
3. Choose GitHub and sign in with your GitHub account.
4. For access, choose **only selected repositories** and grant access only to `thekweigon/werkstoffkompass`, not “all repositories”.
5. Select the repository `werkstoffkompass` and continue.

## 3. Settings
| Setting | Value |
|---|---|
| Project name | your choice; determines the address `<projekt>.pages.dev` (publicly visible) |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Root directory | leave empty |
| Environment variable | `NODE_VERSION` = `22`, for **production and preview** |
| Other variables/secrets | none; do **not** set `VITE_CATALOG_URL` |

If the variable can only be set after creation: Project › Settings › Variables and Secrets, enter it there for “Production” and “Preview”.

Preview deployments: All branches except `main` should get a preview (setting “all non-production branches”). Check this in the project settings under Builds or branch control.

Then “Save and Deploy”. The first build takes a few minutes.

## 4. Check after the first deployment
1. Open `https://<projekt>.pages.dev` on the iPhone in Safari.
2. The app loads and shows the list.
3. The catalog has 41 entries (scroll all the way down).
4. Add the app to the Home Screen (see [User manual](bedienung.md), section 1) and start it from there.
5. Then go through the [Manual test](handtest-iphone.md).

If the build fails: Open the build log under Deployments and pass the message on to the supervisor. Common causes: `NODE_VERSION` is missing, build command or output directory misspelled.

## 5. Find the preview address of a pull request
- On the GitHub page of the pull request, Cloudflare can leave a comment with the preview address `https://<hash>.<projekt>.pages.dev`. This depends on the GitHub connection; I could not check it.
- Reliable: Cloudflare › Workers & Pages › your project › Deployments. The preview deployments are listed there with their branch names; the address is on the entry.

Enter this address in the manual test under “Address of the test installation”.

## 6. Important: everything is public
Without access protection, production and preview addresses can be reached by anyone who knows the address (ADR-0008). With access protection (ADR-0012, permanent, PO decision, 2026-12-21), only invited people reach the app; they sign in with a one-time PIN by email (service of Cloudflare Access). The app itself has no accounts and contains no personal data and no secrets. The repository remains private. Still, only pass addresses on to people who need them. For the behavior with an expired session, see “Expired session” below; for privacy and invitations, see the following section.

## Privacy, invitations and access logs
PO decision, 2026-12-21: The access protection processes email addresses and access data at the hosting provider; the app itself does not process any personal data (NFR-04).

**Sample text for the invitation (PO decision, 2026-12-21: short text in the invitation email, no separate story).** Adapt it if necessary. It does not replace legal advice; if in doubt, get expert advice.

> Privacy notice: Access to the app is protected. When you sign in, you enter your email address and receive a one-time code. In doing so, the access protection processes your email address and access data (time, IP address). The sole purpose is access protection. The operator of the app is responsible; the hosting provider (Cloudflare) processes the data as a service provider. The app itself does not store any personal data and contains no tracking. On request, your access will be withdrawn and your address removed from the list; just reply to this email.

Open and to be checked: It has not been checked whether further obligations apply to this small group (e.g. a data processing agreement with the hosting provider) and whether the text is sufficient. A notice in the app will only follow when the group grows beyond acquaintances.

**Invitation list (PO decision, 2026-12-21).** Only you maintain the list of invited addresses, in the dashboard of the access rule. The addresses are never in the repository.
- Withdraw access: remove the address from the rule **and** revoke the person's session (Zero Trust › Users › Revoke sessions); otherwise an existing session remains valid until it expires. Observe the freeze until 2026-12-21, 13:00 in the section “Expired session”.
- Before every release: go through the list and remove anyone who should no longer have access.

**Access logs (PO decision, 2026-12-21).** The hosting provider's default retention period applies; there is no separate storage and no export. The period is **to be checked**: Look it up in the documentation or in the Cloudflare dashboard and enter it here: retention period = _to be checked_.

## 7. Rollback (back to an earlier version)
1. Cloudflare › Workers & Pages › your project › Deployments.
2. Choose an earlier, working production deployment.
3. In the menu of the entry, choose “Rollback” and confirm.
4. Reload the address and check it.

Permanent correction: have a revert pull request to `main` created, otherwise the next merge overwrites the rollback.

## When does a release go live?
A merge into `main` (Approval 2) alone does not bring anything into production yet.
- **As long as GitHub Actions are paused:** After the merge you deliver from the Mac yourself, step by step according to [Delivery from the Mac](auslieferung-mac.md).
- **As soon as GitHub Actions run again:** The job `deploy` delivers the checked build (ADR-0010).

**Emergency route without Actions:** You deliver with `scripts/deploy/deploy.sh` according to [Delivery from the Mac](auslieferung-mac.md). A check chain on the Mac is not necessary for this (US-019 is open): What is delivered is the same state (tree) that was checked green with `scripts/check.sh` under Linux in the release pull request, and the checks of `deploy.sh` on the Mac ensure that exactly the state of `main` goes into production. Do not deliver directly with other commands and do not put any key into the repository.

## Expired session: behavior of the app (US-020)
Behind the access protection (ADR-0012), a sign-in is valid at most until the end of the configured session duration (1 month) or until you revoke it in the dashboard (Zero Trust › Users › Revoke sessions). The app reacts like this:
- It continues to start from the saved version and checks for new things in the background. If the access protection responds with a redirect, 401/403 or a sign-in page, it shows “Sign-in required – saved version” with “Sign in” instead of “Offline”. The saved catalog remains unchanged and usable.
- “Sign in” leads to the sign-in page of the access protection and then back to the app. New catalog versions and app versions only arrive after that.
- Without a saved version (first start), “Sign-in required” appears instead of “No connection”.
- Without a network, it stays at “Offline”; the app is not left in the process.

Important when you revoke sessions (e.g. for a test, H8 in the manual test):
- Do **not** revoke sessions **before Monday, 2026-12-21, 13:00** (freeze, PO decision).
- Open preview devices with the previous preview version (without US-020) once beforehand with a valid session until the new version has been adopted. Otherwise they do not get out by themselves with an expired session; remedy: delete the Home Screen app and add it again.
- Production (0.1.0, without service worker) is not affected: There, an expired session leads directly to the sign-in page the next time it is loaded.
