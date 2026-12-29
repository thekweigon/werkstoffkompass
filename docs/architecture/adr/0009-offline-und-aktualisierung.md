# ADR-0009: Offline-Nutzung und Aktualisierung – eigener Service Worker für die App, Katalog in IndexedDB

- **Status:** angenommen (Freigabe 1 PO, 2026-12-10)
- **Datum:** 2026-12-09
- **Bezug:** F-03 (US-005, US-006, US-007, US-008), US-015, NFR-02, NFR-05, NFR-08, NFR-10, NFR-12, NFR-13, Qualitätsziele 1–3; ersetzt die Aussage „kein Service Worker“ in ADR-0001 und konkretisiert „Offline später per Service Worker (z. B. Workbox)“ in ADR-0005

## Kontext
Ab Release 2 soll die App nach einmaligem Öffnen mit Netz ohne Netz starten (NFR-12) und den zuletzt gespeicherten Katalog zeigen. Entscheidungen des PO (2026-12-09):
- Der **Katalog ist von der App-Version getrennt.** Der gespeicherte Stand erscheint sofort; bei jedem Öffnen mit Netz wird im Hintergrund geprüft; ein neuer Stand gilt beim nächsten Öffnen oder per „Jetzt anzeigen“ (US-006, US-008). Der Server-Stand ist maßgeblich, auch wenn eine Lieferung zurückgenommen wird.
- **Alles oder nichts** (NFR-13): Ein neuer Stand ersetzt den gespeicherten nur vollständig geladen und fehlerfrei geprüft (US-015).
- **Neue App-Version:** Hinweis mit „Jetzt neu laden“, kein erzwungenes Neuladen; spätestens beim nächsten vollständigen Neustart läuft die neue Version.

Randbedingungen: iOS Safari (aktuelle und vorherige Hauptversion) als Browser und Homescreen-App; kein Hintergrund-Abgleich bei geschlossener App; iOS kann Website-Daten bei Speichermangel entfernen. Hosting Cloudflare Pages (ADR-0008) leitet `/index.html` per Weiterleitung auf `/` um. Größenbudget 500 KB komprimiert einschließlich Service Worker (NFR-05). Laufzeitabhängigkeiten nur `react`/`react-dom` (ADR-0001).

## Optionen

### A. Werkzeug für den Service Worker
| Option | Vorteile | Nachteile |
|---|---|---|
| **A1: eigener Service Worker (~150 Zeilen TypeScript) + kleines Vite-Plugin für die Liste der vorzuhaltenden Dateien** | keine neue Abhängigkeit (Qualitätsziel 3, `npm audit`-Fläche unverändert); genau die zwei benötigten Strategien; Verhalten vollständig lesbar und testbar; wenige KB | Lebenszyklus (install/activate/waiting) selbst richtig umsetzen; Testaufwand |
| A2: `vite-plugin-pwa` (Workbox) | erprobte Strategien, Manifest-Erzeugung, Update-Hilfen | große Build-Abhängigkeitskette (workbox-build, Babel, Rollup-Plugins) mit wiederkehrenden Audit-Meldungen; Konfiguration verdeckt das Verhalten; Katalog-Logik (Prüfung, alles oder nichts, Statusanzeige) müsste trotzdem selbst geschrieben werden; Kopplung an Vite-Hauptversionen |
| A3: nur `workbox-*`-Laufzeitmodule | kleiner als A2 | Laufzeitabhängigkeit gegen ADR-0001; Liste der Dateien trotzdem selbst erzeugen |

### B. Speicherort des Katalogs
| Option | Vorteile | Nachteile |
|---|---|---|
| B1: Service Worker hält `data/catalog.json` im Cache Storage (stale-while-revalidate) | wenig Code in der App | Prüfung (US-015) und „alles oder nichts“ müssten im Worker laufen; App erfährt Stand, Offline-Status und neue Stände nur über Nachrichten; ohne Service Worker (privater Modus, AK-3) kein gespeicherter Stand; Katalog und App-Version wären im selben Mechanismus vermischt |
| **B2: App speichert den geprüften Katalog in IndexedDB über einen Plattform-Port** | Prüfung mit dem vorhandenen `parseCatalog`; ein Schreibvorgang = eine Transaktion (atomar, NFR-13); Status für US-007/US-008 direkt in der App; framework-frei testbar; unabhängig vom Service Worker | IndexedDB-API umständlich (kleiner eigener Wrapper); in Safari gelegentlich hängendes Öffnen → Zeitlimit nötig |
| B3: `localStorage` | einfachste API, synchron | blockiert den Hauptthread, String-Limit ~5 MB (großer Katalog später), keine Transaktion über mehrere Werte |

### C. Erkennen eines neuen Katalogstands
| Option | Vorteile | Nachteile |
|---|---|---|
| C1: nur `catalogVersion` vergleichen | trivial | mehrere Lieferungen am selben Tag werden nicht erkannt (Hinweis US-006) |
| **C2: Inhalt vergleichen (Antworttext byte-gleich)** | erkennt jede Änderung, auch Rücknahmen; kein Hash, keine Krypto-API (funktioniert auch in unsicheren Kontexten) | jede Formatierungsänderung gilt als neuer Stand (unkritisch: dann wird einmal neu gespeichert) |
| C3: HTTP-`ETag` | spart Übertragung | Cloudflare-Verhalten nicht vertraglich; ändert nichts an der Logik – der Browser nutzt ETag bei `cache: 'no-cache'` ohnehin |

## Entscheidung
**A1 + B2 + C2.** Der Service Worker verantwortet ausschließlich die **App-Version** (App-Shell); der **Katalog** wird von der App selbst geladen, geprüft und gespeichert. Keine neue Laufzeit- oder Build-Abhängigkeit.

### 1. Service Worker (App-Shell, US-005)
- **Quelle** `src/sw/` (TypeScript): `sw.ts` (nur Ereignis-Verdrahtung), `strategy.ts` und `precache.ts` (reine, unit-getestete Funktionen). `src/sw/` importiert nur aus `src/sw/` (Guard G12), damit `dist/sw.js` eine eigenständige Datei ohne `import` bleibt (Stufe 40 prüft das).
- **Build:** ein kleines Plugin in `vite.config.ts` gibt `src/sw/sw.ts` als eigenen Einstiegspunkt mit festem Namen `dist/sw.js` (ungehasht, Wurzel) aus und setzt nach dem Bündeln die Liste der vorzuhaltenden Dateien samt Versionskennung ein. Liste = alle Dateien in `dist/` **außer** `_headers`, `sw.js`, `data/**` und `build-id.json` (Zusatz durch ADR-0013, 2026-12-28); `index.html` wird als `./` aufgenommen (Cloudflare leitet `/index.html` auf `/` um; eine umgeleitete Antwort darf Safari nicht für Navigationen verwenden). Versionskennung = Hash über Namen und Inhalt der gelisteten Dateien; damit ändert sich `sw.js` genau dann, wenn sich die App ändert. Falls das Bündeln als zweiter Einstiegspunkt mit Vite 8 nicht sauber gelingt: Ausweichweg zweiter `vite build`-Lauf (`build.lib`, Format `iife`) für `src/sw/sw.ts` im selben `npm run build`.
- **Registrierung** nur im Produktions-Build (`import.meta.env.PROD`), erst nach dem Ereignis `load` (verzögert das erste Laden nicht, US-005 AK-5), über den Port `src/platform/serviceWorker.ts`: `register('./sw.js', { scope: './', updateViaCache: 'none' })`. Fehlt `navigator.serviceWorker` oder scheitert die Registrierung, passiert nichts weiter (US-005 AK-3). Dev-Server ohne Service Worker.
- **install:** alle gelisteten Dateien in den Cache `wk-app-<version>` laden (`cache.addAll`); kein automatisches `skipWaiting`.
- **activate:** alle Caches mit Präfix `wk-app-` außer dem aktuellen löschen (US-005 AK-4), danach `clients.claim()` (beim ersten Besuch übernimmt der Worker die offene Seite ohne Neuladen).
- **fetch:** nur **GET** auf den **eigenen Ursprung** innerhalb des Geltungsbereichs; alles andere wird nicht abgefangen (US-005 AK-8).
  - Navigationen (`request.mode === 'navigate'`): **cache first** mit der vorgehaltenen Shell `./`, unabhängig von Hash und Query (Deep Links `#/material/<id>`, US-005 AK-2); Netz nur, wenn der Cache fehlt.
  - Gelistete Dateien (`assets/*`, Symbole, Manifest): cache first, Netz als Rückfall.
  - Klarstellung: Das einzige `fetch` außerhalb von `src/catalog/` ist der Netz-Rückfall des Workers (im Code mit `guard-ignore` markiert); der Katalog wird weiterhin nur über `src/catalog/` geladen.
  - `data/**` (Katalog): **nicht abgefangen** – die App lädt den Katalog direkt (Abschnitt 2). So gibt es genau eine Kopie des Katalogs auf dem Gerät (US-006 AK-12).
- **Update-Erkennung:** Der Browser prüft `sw.js` bei jeder Navigation (Header `no-cache`, `updateViaCache: 'none'`). Zusätzlich ruft die App `registration.update()` auf, wenn sie in den Vordergrund kommt (`visibilitychange`), höchstens einmal je 60 s (technische Drosselung, keine fachliche Regel), weil eine fortgesetzte Homescreen-App nicht navigiert.
- **App-Update-Hinweis (US-008 AK-7–AK-9):** Gibt es einen wartenden Worker (`registration.waiting`) **und** einen steuernden (`navigator.serviceWorker.controller`), meldet der Port „Update bereit“ (genaue Bedingung: siehe „Änderung (2026-12-10, E2E-Abnahme US-008)“ am Ende); die App zeigt „Neue Version verfügbar“ mit „Jetzt neu laden“. Die Schaltfläche schickt `{ type: 'SKIP_WAITING' }` an den wartenden Worker; nach `controllerchange` lädt der Port die Seite einmal neu; wartet kein Worker mehr (ein anderer Tab hat schon übernommen), lädt er sofort einmal neu. Ohne Aktion wird der wartende Worker aktiv, sobald keine Instanz der App mehr offen ist (iOS: App im Umschalter beenden) – US-008 AK-9. Sprachwahl bleibt über `PreferenceStore` erhalten (US-008 AK-8).

### 2. Katalog offline (US-006 bis US-008)
- **Port** `src/platform/catalogStore.ts` (einzige Stelle für IndexedDB, Guard G1):
  ```ts
  export interface StoredCatalog { text: string; savedAt: string } // raw response text, ISO time
  export interface CatalogStore {
    read(): Promise<StoredCatalog | null>;          // null: nothing stored or store unavailable; never throws
    write(entry: StoredCatalog): Promise<boolean>;  // one readwrite transaction, true only after "complete"
    clear(): Promise<void>;                          // never throws
  }
  export function createIndexedDbCatalogStore(options?: { openTimeoutMs?: number }): CatalogStore; // DB "werkstoffkompass", store "catalog", key "current"
  export function createMemoryCatalogStore(): CatalogStore; // tests, and fallback when IndexedDB is missing
  ```
  Öffnen mit Zeitlimit 1 s (bekanntes Hängen von IndexedDB in Safari); Zeitlimit, Sperre, Kontingent oder fehlende API gelten als „kein Speicher“ – die App arbeitet dann wie Release 1 (US-006 AK-10). Nach dem ersten erfolgreichen Speichern ruft der Port einmal `navigator.storage.persist?.()` auf (ohne Oberfläche, Ergebnis wird ignoriert); eine Garantie gegen Löschen durch iOS gibt es nicht.
- **Datenzugriff** `src/catalog/` (framework-frei):
  ```ts
  // httpCatalogRepository.ts – extended, behaviour of load() unchanged
  export interface FetchedCatalog { catalog: Catalog; text: string }
  fetchCatalog(signal?: AbortSignal): Promise<FetchedCatalog>; // fetch(url, { cache: 'no-cache' }), timeout 8 s, parseCatalog (US-015)
  // offlineCatalogRepository.ts – new
  export type CatalogOrigin = 'stored' | 'network';
  export interface CatalogSnapshot { catalog: Catalog; text: string; origin: CatalogOrigin }
  export type CheckOutcome =
    | { kind: 'unchanged' }                                   // server text === stored text (US-006 AK-9)
    | { kind: 'updated'; snapshot: CatalogSnapshot }          // valid, different, saved (AK-7)
    | { kind: 'unsaved'; snapshot: CatalogSnapshot }          // valid, different, store failed (AK-10)
    | { kind: 'offline'; error: CatalogLoadError }            // network | timeout (US-007 AK-3)
    | { kind: 'failed'; error: CatalogLoadError };            // http | format (AK-8, US-008 AK-6)
  export class OfflineFirstCatalogRepository implements CatalogRepository {
    constructor(remote: { fetchCatalog(signal?: AbortSignal): Promise<FetchedCatalog> }, store: CatalogStore);
    open(signal?: AbortSignal): Promise<CatalogSnapshot>; // stored and valid -> origin 'stored' at once; else fetch + save -> 'network'
    load(signal?: AbortSignal): Promise<Catalog>;         // = open().catalog (keeps the CatalogRepository contract)
    check(signal?: AbortSignal): Promise<CheckOutcome>;   // never touches the stored entry unless the new one is valid
  }
  ```
  - **Start:** gespeicherten Eintrag lesen und mit `parseCatalog` prüfen. Gültig → sofort anzeigen (US-006 AK-1, AK-6: keine Wartezeit auf das Netz). Beschädigt oder unbekannte Hauptversion → Eintrag löschen und wie ohne Speicher weiter (AK-11). Ohne Speicher → Laden wie Release 1 (Zeitlimit 8 s) und danach speichern; schlägt das fehl, Fehlermeldung (US-001 AK-5, NFR-10: höchstens 1 s Speicher + 8 s Netz < 10 s).
  - **Hintergrundprüfung:** nach einem Start aus dem Speicher, beim Zurückkehren in den Vordergrund (höchstens einmal je 60 s), beim Ereignis `online` (nur als Anstoß, nie als Entscheidung; `navigator.onLine` wird nicht verwendet, Guard G13) und manuell (US-008 AK-5).
  - **Alles oder nichts (NFR-13):** gespeichert wird nur ein vollständig gelesener Antworttext, der `parseCatalog` besteht, in **einer** IndexedDB-Transaktion. Abbruch, HTTP-Fehler, Formatfehler oder Zeitlimit lassen gespeicherten und angezeigten Stand unberührt und erzeugen keine Fehlermeldung (US-006 AK-8).
  - **Sitzung bleibt stabil:** ein neuer Stand wird gespeichert, aber nicht angezeigt (US-006 AK-7); er gilt beim nächsten Öffnen (US-008 AK-1) oder per „Jetzt anzeigen“ (US-008 AK-3).
- **Zustand** `src/app/catalog/` (erweitert in US-006, genutzt von US-007/US-008):
  ```ts
  type SyncStatus = 'idle' | 'checking' | 'current' | 'offline' | 'failed';
  interface CatalogContextValue {
    state: CatalogState;                 // unchanged union; 'ready' gains `origin: CatalogOrigin`
    retry(): void;
    sync: { status: SyncStatus; error?: CatalogLoadError };
    pending: CatalogSnapshot | null;     // newer valid state saved (or held) during this session
    applyPending(): void;                // show pending without reload (US-008 AK-3)
    checkNow(): Promise<CheckOutcome>;   // manual check (US-008 AK-5); with pending, 'unchanged' is reported as 'updated'
  }
  ```

### 3. Header, CSP, Cache-Regeln (ADR-0008)
- `public/_headers`: neuer Block `/sw.js` mit `Cache-Control: no-cache` (US-005 AK-7). Bestehende Regeln bleiben: `assets/*` ein Jahr `immutable`, `/`, `index.html`, `manifest.webmanifest`, `data/*` `no-cache`, Symbole ein Tag.
- CSP (Meta in `vite.config.ts` und Header, weiterhin gleichlaufend): zusätzlich ausdrücklich `worker-src 'self'`. `connect-src` bleibt über `default-src 'self'` auf den eigenen Ursprung beschränkt.
- Stufe 40 prüft: `dist/sw.js` vorhanden ⇒ `_headers` hat `/sw.js` mit `no-cache`, CSP enthält `worker-src 'self'`, `dist/sw.js` enthält kein `import`/`importScripts`; Größenbudget schließt `sw.js` ein (bereits durch Summe aller Dateien).

### 4. Nachweis und Tests (Einzelheiten ADR-0006, Ergänzung Release 2)
- Reine Funktionen (`src/sw/strategy.ts`, `precache.ts`, `OfflineFirstCatalogRepository` mit `createMemoryCatalogStore`) als Unit-Tests; `src/sw/sw.ts` ist reine Verdrahtung und wird durch E2E nachgewiesen (aus der Abdeckungsmessung ausgenommen).
- E2E mit echtem Service Worker in **Chromium und WebKit** über einen steuerbaren Testserver (Netz „weg“, Katalog ändern, hängen lassen, mitten im Laden abbrechen, neue `sw.js`). `context.setOffline()` und `page.route()` sind für Offline-Tests verboten, weil Playwright-WebKit damit auch Anfragen blockiert, die der Service Worker beantworten würde (Befund 2026-12-09).
- iPhone-Handtest (Safari und Homescreen-App, Flugmodus, App-Umschalter) ist für US-005 bis US-008 **Pflicht**.

## Konsequenzen
- Offline-Start, Katalogspeicher und App-Update kommen ohne neue Abhängigkeit aus; der eigene Code ist klein, aber sein Lebenszyklus ist fehleranfällig → Unit-Tests der Strategie, E2E in beiden Engines, Handtest.
- Zwei getrennte Versionen auf dem Gerät: App (Cache `wk-app-<version>`) und Katalog (IndexedDB `catalog/current`). Eine App-Aktualisierung löscht nie den Katalog; ein Katalogwechsel lädt nie die App neu.
- Eine neue Schema-Hauptversion des Katalogs auf dem Server wird von einer alten App-Version abgelehnt (bleibt beim gespeicherten Stand, keine Meldung); die neue App-Version kommt über den Service Worker. Liefervertrag: neue Hauptversion erst ausliefern, wenn die passende App-Version produktiv ist.
- Ein später externer Katalog-Ursprung (`VITE_CATALOG_URL`) bleibt möglich: die App lädt ihn selbst; nur `connect-src` und CORS sind anzupassen (ADR-0002).
- Eine spätere native Hülle (ADR-0005) ersetzt `catalogStore` und `serviceWorker` durch eigene Port-Implementierungen.
- Risiko: iOS kann Website-Daten entfernen; dann gilt US-006 AK-5/AK-10 (Verhalten wie beim ersten Start). Risiko: ein fehlerhafter Service Worker könnte eine alte App festhalten → Notausgang ist eine neue `sw.js` (jede Auslieferung erzeugt eine), plus Handtest vor jeder Freigabe 2.

## Änderung (2026-12-10, E2E-Abnahme US-008)
Klarstellung ohne Änderung der Entscheidung:
- **Unvollständiger Katalog (US-008 AK-6):** Kommt die Serverantwort an und bricht das Lesen des Inhalts ab (z. B. Funkabbruch), bleibt die Fehlerart `network` – der erste Start zeigt dann weiter die Verbindungsmeldung (US-001 AK-5). Der Fehler trägt zusätzlich die Markierung `incomplete` („Antwort war angekommen“). Nur die manuelle Prüfung (`check()`) wertet `network` mit dieser Markierung als `failed` („Fehler beim Aktualisieren“, „Erneut versuchen“) statt als `offline`. „Keine Antwort“ (Netzfehler vor den Headern) bleibt `network`/`offline`; ein Zeitlimit bleibt `timeout`/`offline`, auch mitten im Inhalt.
- **Erkennung „App-Update bereit“ (US-008 AK-7):** Der Port meldet nur dann „Update bereit“, wenn `navigator.serviceWorker.controller` gesetzt ist, `registration.active` existiert und `active` nicht der neue Worker selbst ist. Grund: WebKit setzt `controller` per `clients.claim()` schon vor dem Ereignis „installed“ des allerersten Workers; `controller` allein würde dort einen Hinweis ohne neue Version auslösen. Die Bedingung wird bei jedem `statechange` geprüft.
- **Scroll-Ausgleich (US-008 AK-2):** `html { overflow-anchor: none }` schaltet die native Scroll-Verankerung in allen Browsern ab; `useScrollCompensation` gleicht überall aus (Standard `nativeAnchoring = false`, für Tests injizierbar) und gleicht die tatsächliche Verschiebung der Unterkante des Hinweises aus. Grenze für „oberhalb des sichtbaren Bereichs“ ist die Unterkante der klebenden Kopfzeile (sonst 0). Begründung: Eine Erkennung per `CSS.supports('overflow-anchor', 'auto')` ist nicht verlässlich – WebKit (Safari 26) meldet `true`, ankert in der App aber nicht; gleiches Verhalten in allen Browsern ist zudem besser testbar. Bekannte Folge: In Chromium fehlt die native Verankerung für Änderungen oberhalb des Sichtbereichs, die der Hook nicht beobachtet (z. B. beim Sprachwechsel). Zielplattform ist iOS Safari, dort ändert sich nichts.

## Änderung (2026-12-28, ADR-0013, US-023)
Ergänzung ohne Änderung der übrigen Entscheidung:
- **Ausschlussliste des Precache:** `build-id.json` kommt zu `_headers`, `sw.js` und `data/**` hinzu. Die Build-Kennung (`dist/build-id.json`, ADR-0013) ändert sich mit jedem Commit. Stünde sie in der Liste, änderte sich die Versionskennung in `sw.js` bei jedem Commit, und jede Auslieferung löste einen Update-Hinweis aus (US-008, US-023/AK-9). Umgesetzt in `src/sw/precache.ts` (`isExcluded`), unabhängig von der Reihenfolge der Build-Plugins. Der Service Worker reicht `/build-id.json` immer ans Netz durch, auch bei direktem Aufruf im Browser (`classify` → `passthrough` wie bei `sw.js`; korrigiert nach Review, 2026-12-28). Stufe 40 prüft, dass `dist/sw.js` `build-id.json` nicht enthält.
