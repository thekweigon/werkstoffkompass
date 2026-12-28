# ADR-0005: Erweiterungspfad – Plattform-Ports statt direkter Geräte-APIs, native Hülle später

- **Status:** angenommen (Freigabe 1 durch PO, 2026-12-09)
- **Datum:** 2026-12-09
- **Bezug:** Vision „Absehbare Erweiterungen“, US-004 AK-1/AK-7/AK-8, Qualitätsziel 2

## Kontext
Release 1 ist eine reine Online-PWA. Absehbar sind Offline-Nutzung, Kamera/Scan, Push, Sprachsteuerung/Vorlesen, Anbindung von Messgeräten und ein Server-Katalog. iOS Safari bietet **kein Web Bluetooth** und nur eingeschränkte PWA-Funktionen; die Anbindung von Messgeräten erfordert daher später eine native Hülle. Release 1 baut nichts davon, darf es aber nicht verbauen.

## Optionen
| Option | Vorteile | Nachteile |
|---|---|---|
| **A: Ports in `src/platform/`, später Capacitor-Hülle um dieselbe Web-App** | Release 1 bleibt schlank; Hülle nutzt denselben Build (Hash-Routing, relative Pfade); native Plugins (BLE, Kamera, Push, Speicher) ersetzen nur Port-Implementierungen | Ports sind ein wenig Vorarbeit |
| B: Jetzt schon Capacitor | Geräteweg sofort offen | App-Store-Prozess, Signierung, Mehraufwand > 2 Tage, nicht gefordert |
| C: Später Neuentwicklung nativ (Swift) | maximale Integration | Wiederholung der ganzen App, widerspricht „ohne Neubau“ |

## Entscheidung
Option A.
- **Ports** in `src/platform/` (einzige Stelle für Browser-/Geräte-APIs, Guard G1):
  - `preferences.ts`: `PreferenceStore { get(key): string | null; set(key, value): boolean }` – Release 1 über `localStorage`, alle Fehler abgefangen (US-004 AK-8). Später Capacitor Preferences.
  - `environment.ts`: `getDeviceLanguages(): readonly string[]`, `isStandalone(): boolean`.
- **Katalog** über `CatalogRepository` (ADR-0002): Offline-Cache oder Server-Katalog sind weitere Implementierungen.
- **Offline** später per Service Worker (z. B. Workbox) – bewusst nicht in Release 1, um veraltete Stände ohne Aktualisierungskonzept zu vermeiden.
- **Fachlogik** framework-frei in `src/domain/` (Guard G4): wiederverwendbar für Vergleich/Äquivalente, einen Server oder eine spätere Partner-Anwendung.
- **KI-Recherche** später nur über einen eigenen Port mit simuliertem Dienst in Tests (Regeln in `CLAUDE.md`).

## Konsequenzen
- Neue Gerätefunktionen bedeuten: Port-Schnittstelle ergänzen, Web- und ggf. native Implementierung, keine Änderungen in Ansichten außer der neuen Funktion.
- Eine native Hülle erfordert ein eigenes ADR (Capacitor-Version, App-Store, Signierung, CI auf macOS).

## Änderung Release 2 (angenommen, Freigabe 1 PO, 2026-12-10)
„Offline später per Service Worker (z. B. Workbox)“ ist durch ADR-0009 konkretisiert: eigener Service Worker (kein Workbox), Katalog in IndexedDB. Neue Ports in `src/platform/` (einzige Stelle für die jeweiligen Browser-APIs, Guards G1 und G11):
- `catalogStore.ts`: `CatalogStore { read(); write(entry); clear() }` – IndexedDB, wirft nie; in einer nativen Hülle später ein nativer Speicher.
- `serviceWorker.ts`: Registrierung, Meldung „Update bereit“, `applyUpdate()` (App-Version); in einer nativen Hülle entfällt der Service Worker, der Port meldet dann nie ein Update.
- `lifecycle.ts`: `onResume(cb)` (`visibilitychange`), `onOnline(cb)` – nur Anstöße für eine Katalogprüfung, nie die Entscheidung über „offline“ (`navigator.onLine` wird nicht verwendet, Guard G13).
- `documentTitle.ts`: `setDocumentTitle(title)` (US-014).
