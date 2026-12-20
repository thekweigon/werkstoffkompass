# ADR-0001: Plattform und Stack – PWA mit TypeScript, React + Vite, Tailwind

- **Status:** angenommen (Freigabe 1 durch PO, 2026-12-09)
- **Datum:** 2026-12-09
- **Bezug:** US-001…US-004, NFR-02, NFR-03, NFR-05, NFR-08, Qualitätsziele 1–3

## Kontext
Der PO hat entschieden: iOS-Fokus, Auslieferung als PWA über Safari (Homescreen), nur online, kein Server, keine Konten, Release 1 in höchstens 2 Tagen. Spätere Erweiterungen (Offline, Gerätefunktionen, native Hülle, Server-Katalog) dürfen nicht verbaut werden. Bundle-Budget 500 KB komprimiert (NFR-05).

## Optionen
| Option | Vorteile | Nachteile |
|---|---|---|
| **A: Tech-Radar-Standard** – TypeScript, React + Vite, Tailwind; Vitest + Testing Library; Playwright + axe | bekannt im Team, schnelles Gerüst, gutes Test-Ökosystem, React-Code später in Capacitor-Hülle weiterverwendbar | React-Laufzeit (~45 KB gz) |
| B: Preact oder Svelte | kleineres Bundle | Abweichung vom Tech-Radar (ADR nötig), weniger Teamerfahrung; Budget wird auch mit A klar eingehalten |
| C: Native iOS-App (Swift) | volle Gerätefunktionen | widerspricht PO-Entscheidung PWA, nicht in 2 Tagen, kein Web-Weg für andere Plattformen |

## Entscheidung
Option A, ohne Abweichung vom Tech-Radar:
- **Laufzeit:** `react`, `react-dom` – sonst **keine** Laufzeitabhängigkeiten. Router (ADR-0004) und i18n (ADR-0003) sind kleine eigene Module; das senkt Angriffsfläche (Qualitätsziel 3) und Bundlegröße.
- **Build:** Vite, `@vitejs/plugin-react`, TypeScript strict, Tailwind CSS v4 (`@tailwindcss/vite`). `base: './'` (relative Pfade), damit die App unter jedem Pfad und jedem statischen Hosting läuft.
- **Paketverwaltung:** npm mit eingechecktem `package-lock.json`, Node 22 LTS (im Container vorhanden, CI `lts/*`).
- **PWA:** handgeschriebenes `manifest.webmanifest` (`display: standalone`, `start_url`/`scope` `./`), `apple-touch-icon` (180 px PNG), Meta-Tags für iOS (`apple-mobile-web-app-capable`, `viewport-fit=cover`, Safe-Area-Ränder). **Kein Service Worker** in Release 1 (nur online; vermeidet veraltete Caches), siehe ADR-0005.
- **Schichten** (Bausteinsicht arc42 Kap. 5): `src/domain/` (reine Fachlogik, framework-frei), `src/catalog/` (Datenzugriff, framework-frei), `src/i18n/`, `src/platform/` (Browser-/Geräte-APIs), `src/app/` (Shell, Router, Zustand), `src/features/` (Ansichten). Die Grenzen prüft `scripts/check.d/15-guards.sh`.
- **Tests:** Vitest (jsdom) + Testing Library für Unit/Komponenten, Abdeckung ≥ 80 % (v8); Playwright mit `@axe-core/playwright` für E2E, a11y und Touch-Geometrie. `@playwright/test` wird **exakt auf 1.63.0** gepinnt, passend zu den im Container vorinstallierten Browsern (ADR-0006).
- **Statische Analyse:** ESLint (typescript-eslint, react-hooks, jsx-a11y) ohne Warnungen, Prettier.

## Konsequenzen
- Fachlogik (Sortierung, Suche, Filter, Gehaltsdarstellung) ist ohne React testbar und später in einer nativen Hülle, einem Server oder in einer späteren Partner-Anwendung wiederverwendbar.
- Jede weitere Laufzeitabhängigkeit braucht eine Begründung im Plan.
- Gestaltung, Design-Variablen, Dunkelmodus, Manifest und App-Symbol: ADR-0007 (Aufgabe US-001/T7).

## Änderung Release 2 (angenommen, Freigabe 1 PO, 2026-12-10)
Die Aussage „**Kein Service Worker** in Release 1“ ist ab Release 2 überholt: Die Offline-Nutzung (F-03) bringt einen eigenen Service Worker ohne neue Abhängigkeit, siehe ADR-0009. Laufzeitabhängigkeiten bleiben `react` und `react-dom`.
