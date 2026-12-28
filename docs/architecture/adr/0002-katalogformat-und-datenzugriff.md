# ADR-0002: Katalogformat, Schema-Validierung und Datenzugriffsschicht

- **Status:** angenommen (Freigabe 1 durch PO, 2026-12-09)
- **Datum:** 2026-12-09
- **Bezug:** US-001 (AK-1, AK-5, AK-7–AK-9), US-002, US-003, NFR-05, NFR-10, NFR-11, Qualitätsziele 1–3

## Kontext
Release 1 liefert den Demokatalog (30–60 Werkstoffe) als statische Datei mit der App. Später sollen ein großer, gepflegter Katalog mit Server und ein gemeinsamer Katalog mit einer Partner-Anwendung folgen. Das Format ist daher ein **Vertrag** und muss versioniert, sprachneutral und unabhängig von der Programmiersprache prüfbar sein.

## Optionen
| Option | Vorteile | Nachteile |
|---|---|---|
| **A: JSON-Datei, zur Laufzeit per `fetch` geladen, JSON Schema (2020-12) als Vertrag** | Katalog austauschbar ohne Neubau; Ladefehler realistisch testbar (NFR-10); Schema auch für Python/eine Partner-Anwendung nutzbar; Server später nur andere URL | eine Anfrage mehr beim Start |
| B: JSON per `import` ins Bundle | kein Ladefehler möglich, einfacher | Katalog fest im Code; US-001 AK-5/AK-7 nicht sinnvoll; spätere Server-Umstellung berührt alle Aufrufer |
| C: SQLite/IndexedDB | Abfragen, Offline | überdimensioniert für 60 Einträge, widerspricht „kein Server“, mehr Abhängigkeiten |
| Laufzeitprüfung mit zod | ein Typsystem für Prüfung und Typen | Laufzeitabhängigkeit (~13 KB gz), zweite Vertragsquelle neben JSON Schema |

## Entscheidung
Option A. Laufzeitprüfung durch einen kleinen, handgeschriebenen Parser; vollständige Schema-Prüfung in der Prüfkette.

**Dateien**
- Vertrag: `schemas/catalog/v1/catalog.schema.json` (JSON Schema 2020-12, `additionalProperties: false`).
- Daten: `public/data/catalog.json` (wird unverändert nach `dist/data/` ausgeliefert).
- Quellen-Nachweis: `docs/data/katalog-quellen.md` (menschenlesbar, ergänzt das Feld `sources`).

**Schema v1 (Felder)**
| Pfad | Typ | Regel |
|---|---|---|
| `schemaVersion` | string | SemVer, Muster `^1\.\d+\.\d+$` (Hauptversion = Schemaordner) |
| `catalogVersion` | string | Datum `JJJJ-MM-TT` der Datenfassung |
| `groups[]` | `{ id, order }` | `id` Muster `^[a-z][a-z0-9-]*$` (Release 1: `steel`, `stainless-steel`, `aluminium`), `order` Ganzzahl ≥ 1, eindeutig |
| `sources[]` | `{ id, title, publisher, url, license, accessed }` | `url` Format `uri`, `accessed` Datum; `license` beschreibt die Nutzungsgrundlage |
| `materials[]` | Objekt | siehe unten; Liste darf leer sein (US-001 AK-9) |
| `materials[].id` | string | stabil, URL-tauglich, Muster `^[a-z0-9][a-z0-9.-]*$`, z. B. `1.4301`, `en-aw-6082` |
| `materials[].number` | string | Werkstoffnummer; bei Aluminium EN-AW-Nummer (z. B. `EN AW-6082`) |
| `materials[].name` | string | Kurzname, z. B. `X5CrNi18-10`, `EN AW-AlSi1MgMn` |
| `materials[].group` | string | Verweis auf `groups[].id` |
| `materials[].standard` | string | Norm, z. B. `EN 10088-2` |
| `materials[].designations[]` | `{ system, value }` | optional, z. B. `{ "system": "AISI", "value": "304" }` |
| `materials[].composition[]` | Objekt | mind. 1 Eintrag; Reihenfolge = Anzeigereihenfolge (US-003 AK-3) |
| `composition[].element` | string | Elementsymbol, Muster `^[A-Z][a-z]?$` |
| `composition[]` Gehalt | genau eine Form | `{ min?, max? }` (mind. eines), `{ value }` oder `{ balance: true }`; Zahlen 0–100 in Massen-% |
| `materials[].sourceId` | string | Verweis auf `sources[].id` |

Übersetzbare Katalogtexte (Gruppen- und Elementnamen) stehen **nicht** im Katalog, sondern unter stabilen Schlüsseln `group.<id>` und `element.<symbol>` im Textkatalog `catalog` (ADR-0003). Der Katalog bleibt sprachneutral.

**Datenzugriffsschicht** `src/catalog/` (framework-frei)
```ts
export interface CatalogRepository { load(signal?: AbortSignal): Promise<Catalog>; }
export class HttpCatalogRepository implements CatalogRepository { constructor(url: string, timeoutMs = 8000) }
export function parseCatalog(input: unknown): Catalog;            // throws CatalogFormatError
export class CatalogLoadError extends Error { kind: 'network' | 'http' | 'timeout' | 'format' }
```
- Typen `Catalog`, `Material`, `CompositionEntry` in `src/domain/catalog.ts` (handgeschrieben, Spiegel des Schemas).
- Katalog-URL aus `import.meta.env.VITE_CATALOG_URL`, Standard `./data/catalog.json` (relativ zur App). Ein Katalog auf **fremdem Ursprung** wird von der CSP (`default-src 'self'`) blockiert; dafür muss `connect-src` um diesen Ursprung erweitert werden – in der Meta-CSP (`vite.config.ts`) und im Header (`public/_headers`, ADR-0008); zusätzlich braucht der fremde Server CORS-Freigabe.
- Zeitlimit 8 s (`AbortSignal.timeout`) → `CatalogLoadError('timeout')`; damit erscheint die Fehlermeldung sicher vor 10 s (NFR-10).
- `parseCatalog` lehnt eine unbekannte Schema-Hauptversion ab (`kind: 'format'`).
- Nur `src/catalog/` darf `fetch` aufrufen oder die Katalogdatei referenzieren (Guards G2, G5).

**Prüfung** `scripts/check.d/26-catalog.sh`: ajv gegen das Schema, dazu Datenregeln (eindeutige `id`/`number`, gültige Verweise, `min ≤ max`, höchstens ein Basiselement, eindeutige Gruppenreihenfolge). Geprüft werden der Demokatalog und alle gültigen Test-Fixtures `src/test/fixtures/**/*.catalog.json`; absichtlich ungültige Fixtures heißen `invalid-*.json`.

## Konsequenzen
- Schemaänderungen sind Vertragsänderungen: kompatible Ergänzungen erhöhen die Nebenversion; inkompatible erhalten `schemas/catalog/v2/` und eine Anpassung des Parsers in derselben Aufgabe.
- Ein späterer Server-Katalog oder ein Offline-Cache ist eine weitere Implementierung von `CatalogRepository`; Ansichten bleiben unverändert.
- Neue Entwicklungsabhängigkeiten: `ajv`, `ajv-formats` (nur Prüfkette).

## Änderung Release 2 (angenommen, Freigabe 1 PO, 2026-12-10) – ohne Schemaänderung
Schema v1.0.0 bleibt unverändert (Entscheidung PO zu F-04, Minimalvariante).

**Laufzeitprüfung wie Prüfkette (US-015, NFR-14).** `parseCatalog` prüft zusätzlich zur Struktur dieselben **Integritätsregeln** wie Stufe 26 und lehnt den ganzen Katalog mit `CatalogLoadError('format')` ab (Meldung mit Pfad und ggf. doppeltem Wert): `group` und `sourceId` verweisen auf vorhandene Einträge; `materials[].id` und `number` eindeutig; Element je Werkstoff nur einmal; `min ≤ max`; höchstens ein `balance`; `groups[].id` und `order` eindeutig; je Werkstoff keine doppelte Kombination aus `designations[].system` und `value` (US-009).
- **Regelkennungen:** Jede Regel hat eine Kennung (z. B. `ref-group`, `unique-material-id`, `unique-designation`). `scripts/check.d/lib/catalog-check.mjs` exportiert die Liste `DATA_RULES`; zu jeder Kennung gibt es ein Fixture `src/test/fixtures/invalid-rule-<kennung>.json`. Ein Unit-Test lässt **alle** `invalid-*.json` durch `parseCatalog` laufen (müssen abgelehnt werden), ein Selbsttest prüft, dass jede Kennung ein Fixture hat (US-015 AK-9). So bleiben beide Prüfungen gleichlaufend, ohne gemeinsamen Code zwischen Node-Skript und App.
- **Lieferregeln** gelten nur in der Prüfkette, nicht zur Laufzeit: zulässige Normsysteme (`AISI`, `UNS`, `AA`, Liefervertrag; US-009 AK-12), Umfang des Demokatalogs, unbenutzte Quellen (Warnung). Begründung: Ein weiteres Normsystem soll per Datenlieferung ohne App-Änderung erscheinen (F-04); eine Systemliste im App-Code würde das verhindern. Fixtures dafür heißen `delivery-invalid-*.json`; Stufe 26 muss sie ablehnen, `parseCatalog` muss sie annehmen.
- **Vorwärtskompatibel (US-015 AK-8):** Unbekannte Felder werden auf allen Ebenen ignoriert (auch in `composition[]`, bisher dort abgelehnt), solange die Pflichtfelder gültig sind und die Hauptversion `1` ist. Das Fixture `future-minor.json` (Nebenversion `1.9.0`, Zusatzfelder) liegt außerhalb der Stufe-26-Muster, weil Schema v1.0.0 Zusatzfelder ablehnt.

**Offline (ADR-0009).** `OfflineFirstCatalogRepository` ist die angekündigte weitere Implementierung von `CatalogRepository`; `HttpCatalogRepository.fetchCatalog()` liefert zusätzlich den Antworttext für den Inhaltsvergleich. Gespeichert wird nur, was `parseCatalog` besteht; beim Lesen aus dem Speicher wird erneut geprüft.

**Liefervertrag.** Eine neue Schema-Hauptversion darf erst ausgeliefert werden, wenn die passende App-Version produktiv ist; ältere App-Stände behalten sonst den gespeicherten Stand (ADR-0009, Konsequenzen).
