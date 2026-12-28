# ADR-0005: Extension path – platform ports instead of direct device APIs, native shell later

> English version of [`docs/architecture/adr/0005-erweiterungspfad-nativ.md`](../../../architecture/adr/0005-erweiterungspfad-nativ.md). The German file is the source.

- **Status:** accepted (Approval 1 by PO, 2026-12-09)
- **Date:** 2026-12-09
- **Reference:** Vision “Foreseeable extensions”, US-004 AK-1/AK-7/AK-8, quality goal 2

## Context
Release 1 is a pure online PWA. Foreseeable extensions are offline use, camera/scan, push, voice control/reading aloud, connection of measuring devices and a server catalog. iOS Safari offers **no Web Bluetooth** and only limited PWA functions; connecting measuring devices will therefore later require a native shell. Release 1 builds none of this, but must not block it.

## Options
| Option | Advantages | Disadvantages |
|---|---|---|
| **A: Ports in `src/platform/`, later a Capacitor shell around the same web app** | release 1 stays lean; the shell uses the same build (hash routing, relative paths); native plugins (BLE, camera, push, storage) only replace port implementations | ports are a little preparatory work |
| B: Capacitor right now | device path open immediately | App Store process, signing, extra effort > 2 days, not required |
| C: Later native redevelopment (Swift) | maximum integration | repeating the whole app, contradicts “without a rebuild” |

## Decision
Option A.
- **Ports** in `src/platform/` (only place for browser/device APIs, guard G1):
  - `preferences.ts`: `PreferenceStore { get(key): string | null; set(key, value): boolean }` – release 1 via `localStorage`, all errors caught (US-004 AK-8). Later Capacitor Preferences.
  - `environment.ts`: `getDeviceLanguages(): readonly string[]`, `isStandalone(): boolean`.
- **Catalog** via `CatalogRepository` (ADR-0002): offline cache or server catalog are further implementations.
- **Offline** later via service worker (e.g. Workbox) – deliberately not in release 1, to avoid outdated states without an update concept.
- **Domain logic** framework-free in `src/domain/` (guard G4): reusable for comparison/equivalents, a server or a later partner application.
- **AI research** later only via a port of its own with a simulated service in tests (rules in `CLAUDE.md`).

## Consequences
- New device functions mean: extend the port interface, add a web and, where applicable, a native implementation, no changes in views except for the new function.
- A native shell requires an ADR of its own (Capacitor version, App Store, signing, CI on macOS).

## Change in release 2 (accepted, Approval 1 PO, 2026-12-10)
“Offline later via service worker (e.g. Workbox)” is made concrete by ADR-0009: our own service worker (no Workbox), catalog in IndexedDB. New ports in `src/platform/` (only place for the respective browser APIs, guards G1 and G11):
- `catalogStore.ts`: `CatalogStore { read(); write(entry); clear() }` – IndexedDB, never throws; in a native shell later a native store.
- `serviceWorker.ts`: registration, “update ready” message, `applyUpdate()` (app version); in a native shell there is no service worker, the port then never reports an update.
- `lifecycle.ts`: `onResume(cb)` (`visibilitychange`), `onOnline(cb)` – only triggers for a catalog check, never the decision about “offline” (`navigator.onLine` is not used, guard G13).
- `documentTitle.ts`: `setDocumentTitle(title)` (US-014).
