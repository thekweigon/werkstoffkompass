---
id: F-03
titel: Offline use
stories: [US-005, US-006, US-007, US-008, US-020]
---

# F-03: Offline use

> English version of [`docs/features/F-03-offline-nutzung.md`](../../features/F-03-offline-nutzung.md). The German file is the source.

## Description
The app can also be used without a network, e.g. in shop halls without reception: after being opened for the first time with a network, it starts without a connection and shows the most recently stored catalog and all functions of F-01 and F-02. New catalog versions and new app versions reach the device as soon as a network is available again and are shown to the user in a traceable way (catalog version, offline status).

## Benefit
The skilled worker can rely on the app even if there is no reception or only weak reception at the place of use. They can see which catalog version they are currently using.

## Scope limits
- No server of its own, no accounts in the app, no personal data in the app; only the delivered app files and the catalog are stored on the device. Access is restricted to invited persons by the operator's access protection in front of the app (one-time PIN by email, ADR-0012); it also remains in place after the presentation. Its processing of email addresses and access data lies with the hosting provider, not in the app (PO decision, 2026-12-21).
- No background synchronization while the app is closed (iOS does not offer this reliably for web apps); updates take place when the app is opened or on request.
- No change to the catalog format (schema v1 stays); the large, editorially maintained catalog with real standards data remains “later”.
- Device functions (camera, push), voice control and further languages remain “later” (see `docs/vision.md`).

## Stories and order
1. US-005 Scaffold: app interface can be started offline (service worker, app shell) – size M
2. US-006 Catalog available offline (store, use offline, check in the background) – size M
3. US-007 Display of catalog version and offline status – size S
4. US-008 Switch to a new catalog version and a new app version – size M
5. US-020 Detect that sign-in is required (detect an expired sign-in at the access protection according to ADR-0012, show “Anmeldung nötig” (Sign-in required) instead of “Offline”) – size S to M; requires US-006 and US-008; release 2 should go into production only after that (PO decision open)

US-006 requires US-005 and the runtime check from US-015 (only checked versions are stored). After that, US-007 and US-008 can be delivered independently of each other.

## Effects on the architecture (only named, not decided)
- New ADR needed: offline strategy and updating (service worker, cache strategy per file type, update process). It specifies or supersedes the statement “offline later via service worker” in ADR-0005 and “no service worker in release 1” in ADR-0001.
- ADR-0002: The offline cache is another implementation of `CatalogRepository`; the consequences statement of the ADR already covers this; the details (storage location, check before storing) belong in the new ADR.
- ADR-0008 and `public/_headers`: deliver the service worker file without caching, check the CSP for workers.
- ADR-0006 and check chain: offline E2E tests (network blocked) in Chromium and WebKit; the size check (stage 40) includes the service worker. The architect must clarify in advance whether Playwright WebKit supports service workers.
- arc42: the constraint “online only”, the context, runtime view 6.1 and the risk “no offline without a service worker” must be updated.
- New dependency (e.g. Workbox) only with a justification in the plan; deviation from the tech radar only via an ADR.

## Working method (lessons from release 1)
Each story of this feature is checked early in a preview (Cloudflare Pages, branch preview) and by a manual test on the iPhone, not only at the end; offline behavior can be checked reliably only on a real device. See `docs/quality-goals.md`, section “Arbeitsweise-Gates” (working-method gates).
