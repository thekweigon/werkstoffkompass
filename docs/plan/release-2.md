# Release 2 – Überblick über die Arbeitspläne

- **Umfang:** F-05 (US-014, US-015, US-016, US-017), F-03 (US-005, US-006, US-007, US-008), F-04 (US-009, US-010; US-011 zurückgestellt), F-02 Prüfung Französisch (US-012; US-013 als Mechanik, Abschluss nach menschlicher Prüfung). Reihenfolge nach Entscheidung PO: F-05, F-03, F-04, Französisch-Prüfung; technisch zwingend ist nur US-015 vor US-006 und US-005 vor US-006.
- **Architektur:** ADR-0009 (neu) und Änderungen „Release 2“ in ADR 0001–0006, 0008, alle **angenommen** (Freigabe 1 PO, 2026-12-10); arc42 Abschnitte 2–12 nachgeführt. Bereits umgesetzt (Architekt): Guards G11–G13 in Stufe 15 und die Service-Worker-Prüfung in Stufe 40 (greift, sobald `dist/sw.js` existiert).
- **Neue Abhängigkeiten:** keine Laufzeitabhängigkeit. Eine optionale Entwicklungsabhängigkeit `fake-indexeddb` für Unit-Tests des Speicher-Ports (US-006), siehe Punkt 4 unter „Freigabe 1“.

## Reihenfolge und Parallelität

```mermaid
flowchart LR
  S1["Schritt 1 (F-05)<br/>US-015 ∥ US-016 ∥ US-014 ∥ US-017"] --> S2["Schritt 2<br/>US-005 ∥ US-010 ∥ US-012"]
  S2 --> S3["Schritt 3<br/>US-006 ∥ US-009 ∥ US-013 (Mechanik)"]
  S3 --> S4["Schritt 4<br/>US-007 ∥ US-008/T1 (App-Version)"]
  S4 --> S5["Schritt 5<br/>US-008/T2 (Katalog-Hinweis, manuelle Prüfung)"]
  S5 --> S6["Schritt 6<br/>Textstand einfrieren, Prüfliste erzeugen (US-012/T3), Release 0.2.0"]
  S6 -. nach menschlicher Prüfung .-> S7["Folgeauslieferung<br/>US-013/T2: Status released"]
```

| Schritt | Aufgaben (parallel, keine überlappenden Dateien) | Voraussetzung | Aufwand (Agent-Tage) |
|---|---|---|---|
| 1 | US-015/T1 (`fullstack-dev`), US-015/T2 (`data-analyst`), US-016/T1 (`frontend-dev`), US-014/T1 (`frontend-dev`), US-017/T1 (`fullstack-dev`) | Freigabe 1 | 0,5 + 0,5 + 0,5 + 0,5 |
| 1b | Abnahmetests US-014, US-015, US-016 (`tester`, je eigene Spec-Datei, parallel) | Integration Schritt 1 | 0,5 |
| 2 | US-005/T1 (`fullstack-dev`), US-010/T1 (`frontend-dev`), US-012/T1 (`fullstack-dev`) | Schritt 1 integriert | 1,5 + 0,5 + 0,5 |
| 2b | US-005/T2 (`tester`: Testserver + Offline-E2E), US-010/T2 (`tester`) | jeweils T1 | 0,5 + 0,25 |
| 3 | US-006/T1 (`fullstack-dev`), US-009/T1 (`frontend-dev`), US-009/T2 (`data-analyst`), US-013/T1 (`fullstack-dev`) | US-005, US-015 integriert | 1,5 + 1 + 0,25 + 0,5 |
| 3b | US-006/T2 (`tester`), US-009/T3 (`tester`) | jeweils T1 | 0,5 + 0,25 |
| 4 | US-007/T1 (`frontend-dev`), US-008/T1 (`fullstack-dev`) | US-006 integriert | 0,5 + 0,5 |
| 5 | US-008/T2 (`frontend-dev`), danach US-007/T2 und US-008/T3 (`tester`) | US-007/T1, US-008/T1 | 0,5 + 0,5 |
| 6 | US-012/T3 Prüfliste erzeugen (Supervisor führt Skript aus), Release-Vorbereitung (`release-manager`) | alle Texte eingefroren | 0,25 |
| je PR | Doku (`tech-writer`): Changelog, Handbuch, Handtest-Liste – **nacheinander**, nie zwei Doku-Aufgaben gleichzeitig | Integration des PR | 0,25 je PR |

**Gesamt:** etwa 11–12 Agent-Tage Arbeit; mit Parallelität etwa **5–6 Arbeitstage** Durchlaufzeit, zuzüglich Wartezeit auf iPhone-Handtests und Freigaben des PO (je Offline-Story ein Handtest, Gate „iPhone-Handtest früh“). Keine Story ist größer als M; US-006 liegt an der oberen Grenze (Teilung vorbereitet, siehe Plan US-006).

## Gemeinsame Dateien – je Schritt genau ein Schreiber

| Datei / Bereich | Schritt 1 | Schritt 2 | Schritt 3 | Schritt 4 | Schritt 5 |
|---|---|---|---|---|---|
| `src/test/fixtures/**` (inkl. README) | US-015/T2 | – | US-009/T2 | – | – |
| `scripts/check.d/lib/catalog-check.mjs`, `26-catalog.sh` | US-015/T2 | – | US-009/T2 | – | – |
| `src/catalog/parseCatalog.ts`, `src/catalog/catalog.test.ts` | US-015/T1 | – | US-009/T1 | – | – |
| `src/catalog/*` außer `parseCatalog.ts` | – | – | US-006/T1 | – | – |
| `scripts/check.d/15-guards.sh` | US-016/T1 (G14) | US-005/T1 (G15) | – | – | – |
| `scripts/check.d/lib/i18n-check.mjs`, `i18n-check.test.mjs`, `25-i18n.sh` | US-016/T1 (nur Testname in `i18n-check.test.mjs`) | US-012/T1 | US-013/T1 | – | – |
| `src/platform/index.ts` | US-014/T1 | US-005/T1 | US-006/T1 | – | – |
| `src/app/App.tsx` | US-014/T1 | – | – | US-008/T1 | – |
| `src/app/App.test.tsx` | US-014/T1 | – | – | US-008/T1 | – |
| `src/app/router/route.ts` (+Test) | US-014/T1 (nur Export `ROUTE_NAMES`) | US-010/T1 | – | – | – |
| `src/features/search/useOverviewQuery.ts` | – | US-010/T1 | – | – | US-008/T2 |
| `src/features/updates/UpdateNotices.tsx`, `updates.json` | – | – | – | US-008/T1 (neu) | US-008/T2 |
| `e2e/us-003-detail.spec.ts`, `e2e/us-001-catalog.spec.ts` | – | – | US-009/T3 bzw. US-006/T2 | – | – |
| `docs/review/README.md` | – | US-012/T1 | US-013/T1 | – | – |
| `src/app/AppShell.tsx` | US-017/T1 (nur Kommentar) | – | – | – | – |
| `src/app/catalog/*` | – | – | US-006/T1 | – | – |
| `src/features/overview/OverviewPage.tsx` | – | US-010/T1 | – | US-007/T1 | – |
| `src/features/status/OverviewStatus.tsx` | – | – | – | US-007/T1 (neu) | US-008/T2 |
| `src/features/detail/*` | US-016/T1 | – | US-009/T1 | – | – |
| `src/features/search/*` | US-016/T1 | US-010/T1 | – | – | – |
| `src/i18n/format.ts` | – | – | – | US-007/T1 | – |
| `src/i18n/index.ts` | US-016/T1 | – | – | US-007/T1 | – |
| Textkataloge `src/i18n/locales/{de,fr}/<ns>.json` | je Aufgabe nur der eigene Namensraum: `title` (US-014) | `search` (US-010) | `detail`, `equivalents` (US-009) | `offline` (US-007), `updates` (US-008/T1) | `updates` (US-008/T2) |
| `src/i18n/locks/fr/*.lock.json` | **generiert** – nach jeder Integration neu erzeugen (Supervisor) | ← | ← | ← | ← |
| `vite.config.ts`, `public/_headers`, `playwright.config.ts`, `tsconfig*.json`, `vitest.config.ts`, `eslint.config.js` | – | US-005/T1 | – | – | – |
| `package.json`, `package-lock.json` | – | – | US-006/T1 (nur falls `fake-indexeddb` freigegeben) | – | – |
| `e2e/support/app-server.ts` | – | US-005/T2 | – (nur lesen) | – | – |
| `.github/workflows/*`, `public/manifest.webmanifest`, `public/icons/*` | US-017/T1 | – | – | – | – |
| `CHANGELOG.md`, `docs/manual/*`, `README.md` | Doku-Aufgabe des jeweils integrierten PR (`tech-writer`), nacheinander | ← | ← | ← | ← |
| `docs/data/katalog-liefervertrag.md` | US-015/T2 | – | US-009/T2 | – | – |
| `docs/plan/STATUS.md` | nur Supervisor | ← | ← | ← | ← |

Generierte Dateien (FR-Locks, später die Prüfliste) werden nach jedem Cherry-Pick **neu erzeugt**, nie von Hand zusammengeführt.

## Branches und Pull Requests

**Entscheidung PO (2026-12-10, Freigabe 1 Punkt 5):** Umsetzung Story für Story auf dem Arbeitsbranch der Sitzung, je Story eine Vorschau und ein iPhone-Handtest, am Ende ein Release-PR nach `main` (Freigabe 2). Der folgende Vorschlag mit `release/0.2.0` und Story-PRs gilt damit nicht; die PR-Bündelung unten bleibt als Gliederung der Handtests.


Empfehlung: ein Integrationsbranch `release/0.2.0` (von `main`), Story-Branches `story/US-0xx-kurzname` davon. Jeder Story-Branch bekommt eine Cloudflare-Vorschau (Gate „Vorschau früh“), der PR zielt auf `release/0.2.0`. Freigabe 2 bleibt der Merge des Release-PR `release/0.2.0` → `main`. So bleibt `main` = Produktion, und die Offline-Funktionen gehen erst gemeinsam live.

| PR | Inhalt | Begründung |
|---|---|---|
| PR-1 | US-015 + US-016 + US-014 + US-017 (F-05) | vier kleine, unabhängige Stories; ein gemeinsamer Handtest |
| PR-2 | US-005 | Service Worker allein prüfen (Vorschau + iPhone), bevor Daten offline gespeichert werden |
| PR-3 | US-010 | klein, unabhängig |
| PR-4 | US-006 | Kern von F-03, eigener Handtest |
| PR-5 | US-009 | Detailansicht, Liefervertrag |
| PR-6 | US-007 + US-008 | gleiche Oberfläche (Statuszeile, Hinweise), gemeinsamer Handtest |
| PR-7 | US-012 + US-013 (Mechanik) | nur Skripte und Prüfkette, keine Oberfläche |
| Release-PR | `release/0.2.0` → `main`, Version 0.2.0, Release Notes | Freigabe 2 |

Bei mehr Wunsch nach Einzel-PRs lässt sich PR-1 nach Stories teilen; die Dateien überlappen nicht.

## Arbeitsweise-Gates je Story (aus `docs/quality-goals.md`)
- **Vorschau früh:** Vorschau-Adresse je Story-Branch in `docs/plan/STATUS.md`; Smoke-Test dort vor dem Review.
- **iPhone-Handtest früh:** Punkte je Story im jeweiligen Plan (Abschnitt „Handtest“) und in `docs/manual/handtest-iphone.md`; Pflicht für US-005 bis US-008.
- **WebKit vor jedem Push:** `E2E_REQUIRE_WEBKIT=1 scripts/check.sh` lokal; der Bericht jeder Aufgabe nennt den Lauf.
- **Release Notes vor dem Merge:** Abgleich mit den Stories, Stand Französisch (Beta), Katalogstand, bekannte Einschränkungen (iOS kann gespeicherte Daten löschen).

## Pläne
`docs/plan/US-005.md` … `US-010.md`, `US-012.md` … `US-017.md`. US-011 ist zurückgestellt und nicht geplant.

## Punkte für Freigabe 1 (Release 2)

Alle Punkte 1–7 vom PO am 2026-12-10 wie empfohlen freigegeben.

1. **ADR-0009 Offline:** eigener Service Worker ohne Workbox; App-Shell „cache first“; Katalog von der App in IndexedDB, Inhaltsvergleich, alles oder nichts; Hinweise statt erzwungenem Neuladen. Empfehlung: annehmen.
2. **Testweg Offline (ADR-0006, Änderung):** Offline-E2E über einen steuerbaren Testserver in Chromium und WebKit; iPhone-Handtest für US-005–US-008 Pflicht. Empfehlung: annehmen.
3. **Integritäts- vs. Lieferregeln (ADR-0002, Änderung):** Die App lehnt widersprüchliche Kataloge ab, aber **nicht** ein unbekanntes Normsystem (das prüft nur die Prüfkette), damit neue Systeme ohne App-Änderung kommen. Empfehlung: annehmen.
4. **`fake-indexeddb` (Entwicklungsabhängigkeit, nur Tests, ohne eigene Abhängigkeiten):** ermöglicht Unit-Tests des Speicher-Ports (Abdeckung ≥ 80 %). Alternative ohne Abhängigkeit: Port nur per E2E prüfen und aus der Abdeckung ausnehmen. Empfehlung: zulassen.
5. **Branch-/PR-Zuschnitt:** Integrationsbranch `release/0.2.0`, sieben PRs wie oben; die Story-PRs mergt der PO (oder er erlaubt dem Supervisor ausdrücklich das Mergen in den Integrationsbranch). Empfehlung: Zuschnitt annehmen, Merge-Regel festlegen.
6. **US-013:** Mechanik (Freigabeprüfung) in Release 2 liefern, Status `released` erst in einer Folgeauslieferung nach der menschlichen Prüfung. Empfehlung: annehmen.
7. **Technische Festlegungen ohne fachliche Wirkung, zur Kenntnis:** Datumsformat „9. Dezember 2026“ (`dateStyle: 'long'`), automatische Katalogprüfung beim Start, beim Zurückkehren in die App (höchstens einmal je Minute) und bei wiederkehrender Verbindung.
