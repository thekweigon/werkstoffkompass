# Architekturdokumentation (arc42, kompakt)

Stand: 2026-12-10, Release 1 (US-001 bis US-004) und **Planung Release 2** (F-03 Offline, F-04 Entsprechungen, F-05 Robustheit, Prüfung Französisch; US-005 bis US-017 ohne US-011). ADR 0001–0007 wurden mit Freigabe 1 am 2026-12-09 angenommen, ADR-0008 setzt die Hosting-Entscheidung des PO um. ADR-0009 und die Änderungen „Release 2“ in ADR 0001–0006 und 0008 wurden mit Freigabe 1 für Release 2 am 2026-12-10 **angenommen**; die mit „Release 2“ markierten Teile dieses Dokuments beschreiben den geplanten Zustand.

## 1. Einführung und Ziele
Siehe `docs/vision.md` und `docs/quality-goals.md`. Top-3-Qualitätsziele: (1) funktionale Eignung – alle AK automatisiert getestet, (2) Wartbarkeit – modular, Abdeckung ≥ 80 %, Lint fehlerfrei, (3) Sicherheit – keine bekannten Schwachstellen hoch/kritisch.

## 2. Randbedingungen
| Randbedingung | Folge |
|---|---|
| iOS-Fokus, PWA über Safari/Homescreen; Release 1 nur online, ab Release 2 auch offline (F-03) | Web-App, Test mit WebKit; ab Release 2 eigener Service Worker für die App-Shell und Katalog in IndexedDB (ADR-0009); kein Hintergrund-Abgleich bei geschlossener App |
| Katalog getrennt von der App-Version, alles oder nichts (Entscheidung PO, NFR-13) | Katalog wird von der App geladen, geprüft (`parseCatalog`, US-015) und atomar gespeichert; der Service Worker fängt `data/**` nicht ab |
| Kein eigener Server, keine Konten und keine personenbezogenen Daten in der App; Zugangsschutz des Hosters vorgeschaltet (ADR-0012, dauerhaft, Entscheidung PO, 2026-12-21) | statische Dateien; Katalog als JSON mit der App; E-Mail-Adressen und Zugriffsprotokolle verarbeitet nur der Zugangsschutz beim Hoster (NFR-04) |
| Lizenzfreie Demodaten (30–60 Werkstoffe: Stähle, nichtrostende Stähle, Aluminium) | Quellen im Katalog und in `docs/data/katalog-quellen.md` |
| DE (Quelle) + FR, WCAG 2.2 AA | Textkataloge, `lang`-Attribut, axe-Prüfung, Touch-Ziele ≥ 44 px |
| Release 1 in höchstens 2 Tagen | Tech-Radar-Standard, minimale Abhängigkeiten |
| Gestaltung frei, iOS-Stil, Dunkelmodus Pflicht (Vision „Gestaltung“) | Design-Variablen in `src/styles/theme.css`, `prefers-color-scheme`, a11y-Prüfung in beiden Modi (ADR-0007) |
| Hosting: Cloudflare Pages unter `*.pages.dev` (ADR-0008), Zugang dauerhaft nur für Eingeladene über Cloudflare Access (ADR-0012, Entscheidung PO, 2026-12-21) | Hash-Routing und relative Pfade: läuft auf jedem statischen Hosting (ADR-0004) |

## 3. Kontextabgrenzung
```mermaid
flowchart LR
  FA["Facharbeiter<br/>(iPhone, Safari / Homescreen)"] -->|bedient, VoiceOver| WK["Werkstoffkompass (PWA)"]
  WK -->|HTTPS GET index.html, JS, CSS, data/catalog.json| HO["Cloudflare Pages<br/>(*.pages.dev, ADR-0008)"]
  QU["Öffentliche Quellen<br/>(Demodaten)"] -. redaktionell, einmalig .-> KAT["Katalogdatei + Schema v1"]
  KAT -->|Build/Deploy| HO
  AM["Partner-Anwendung (später)"] -. gemeinsamer Katalogvertrag .-> KAT
  MG["Messgerät (später, native Hülle)"] -. Bluetooth .-> WK
```
Release 1 hat genau einen Nachbarn zur Laufzeit: das statische Hosting. Gestrichelt: spätere Erweiterungen.

**Ab Release 2:** Das Hosting bleibt der einzige Nachbar, ist aber nicht mehr ständig nötig. Auf dem Gerät liegen zwei getrennte Stände: die App-Shell im Cache Storage (`wk-app-<version>`, verwaltet vom Service Worker) und der zuletzt geprüfte Katalog in IndexedDB (`werkstoffkompass/catalog/current`, verwaltet von der App). Ohne Netz startet die App aus diesen Ständen; mit Netz prüft sie im Hintergrund auf neue Stände.

## 4. Lösungsstrategie
| Ziel / Anforderung | Ansatz | ADR |
|---|---|---|
| PWA, schnell, kleine Angriffsfläche | React + Vite + TS + Tailwind; Laufzeit nur `react`/`react-dom`; eigener Router und eigenes i18n | 0001 |
| Katalog austauschbar, Vertrag für spätere Erweiterungen | JSON + JSON Schema v1, Laden über `CatalogRepository`, Parser zur Laufzeit, ajv in der Prüfkette | 0002 |
| DE/FR, weitere Sprachen ohne Code | Textkataloge je Sprache und Namensraum, Register aus `meta.json`, ein Formatmodul, Lock für veraltete Übersetzungen | 0003 |
| Deep Links auf statischem Hosting, Zurück erhält Zustand | Hash-Routing, Suche/Filter in der Adresse, Scrollposition im Speicher | 0004 |
| Erweiterbar zu Offline, Gerätefunktionen, nativer Hülle | Plattform-Ports in `src/platform/`, framework-freie Fachlogik | 0005 |
| iOS-Stil, Dunkelmodus, zentrale Farben/Schriften | semantische CSS-Variablen + Tailwind `@theme`, Guard G10 | 0007 |
| Qualitätsziele messbar | Prüfkette `scripts/check.d/` (Stufen 10–70), WebKit in CI | 0006 |
| Offline-Start, Katalog getrennt von der App, alles oder nichts (Release 2) | eigener Service Worker (App-Shell, cache first), Katalog in IndexedDB über Port, Inhaltsvergleich, Prüfung vor dem Speichern, Hinweise statt erzwungenem Neuladen | 0009 |
| Laufzeitprüfung wie Prüfkette (Release 2) | Integritätsregeln in `parseCatalog` und Stufe 26 mit gemeinsamen Regelkennungen und Fixtures | 0002 (Änderung R2) |
| Offline nachweisbar in WebKit (Release 2) | steuerbarer Testserver statt `setOffline`, iPhone-Handtest Pflicht | 0006 (Änderung R2) |

## 5. Bausteinsicht
```mermaid
flowchart TB
  subgraph app["src/app – Shell"]
    SHELL["AppShell<br/>(Kopf, Sprachumschalter, Inhalt)"]
    ROUTER["router/<br/>parseRoute, formatRoute, useRoute, navigate"]
    STATE["CatalogProvider / useCatalogState<br/>(loading | error | empty | ready)"]
  end
  subgraph features["src/features – Ansichten"]
    OV["overview/<br/>Liste, Lade-/Fehler-/Leer-Zustand"]
    SE["search/<br/>Suchfeld, Gruppen-/Elementfilter, Trefferzahl"]
    DE["detail/<br/>Metadaten, Elementtabelle, Quelle, nicht gefunden"]
    LA["language/<br/>Sprachumschalter"]
  end
  subgraph domain["src/domain – Fachlogik (framework-frei)"]
    TYPES["catalog.ts (Typen)"]
    SORT["sort.ts"]
    SEARCH["search.ts / filter.ts"]
    COMP["composition.ts"]
  end
  subgraph catalog["src/catalog – Datenzugriff (framework-frei)"]
    REPO["CatalogRepository<br/>HttpCatalogRepository"]
    PARSE["parseCatalog"]
  end
  subgraph i18n["src/i18n"]
    REG["registry, translate, I18nProvider"]
    FMT["format.ts (einziges Formatmodul)"]
    LOC["locales/&lt;lang&gt;/*.json, locks/"]
  end
  THEME["src/styles/theme.css<br/>Design-Variablen hell/dunkel"]
  PLAT["src/platform<br/>preferences, environment"]
  DATA[("public/data/catalog.json<br/>schemas/catalog/v1/")]

  SHELL --> ROUTER & STATE & LA
  ROUTER --> OV & DE
  OV --> SE
  OV & SE & DE --> domain
  OV & SE & DE & LA --> REG & FMT
  STATE --> REPO --> PARSE --> TYPES
  REPO -->|fetch| DATA
  REG --> LOC
  REG --> PLAT
  features -.-> THEME
```
| Baustein | Verantwortung | Darf nicht |
|---|---|---|
| `src/domain/` | Typen, Sortierung (Gruppenreihenfolge aus Katalog, dann Werkstoffnummer natürlich sortiert), Suche (Normalisierung: Groß/klein, Leerzeichen, `.`, `-` ignorieren), Filter (UND), Einordnung des Gehalts | React, Browser-APIs, Texte |
| `src/catalog/` | Katalog laden (Zeitlimit 8 s), prüfen, Fehlerarten | React, UI-Texte |
| `src/i18n/` | Sprachregister, `t`, Sprachwahl, `html lang`, Zahlenformat | Fachlogik |
| `src/platform/` | Zugriff auf `localStorage`, `navigator.language`, Standalone-Erkennung | Fachlogik |
| `src/app/` | Shell, Routing, Katalogzustand | Fachregeln |
| `src/features/` | Ansichten, Barrierefreiheit | direkte Browser-APIs, `fetch`, Formatierung |

### 5.1 Bausteine ab Release 2 (geplant)
```mermaid
flowchart TB
  subgraph app["src/app"]
    STATE2["CatalogProvider<br/>state, sync, pending, applyPending, checkNow"]
    TITLE["title/<br/>titleFor(route, state, t)"]
    UPD["AppUpdateProvider<br/>(App-Version bereit?)"]
  end
  subgraph features["src/features"]
    STL["status/OverviewStatus<br/>Katalogstand, Offline-Hinweis, Prüfen"]
    NOT["updates/UpdateNotices<br/>Neue Version / Neuer Katalogstand"]
    EQ["detail/Equivalents<br/>Entsprechungen, Verweise"]
    SYS["search/SystemFilter"]
  end
  subgraph catalog["src/catalog"]
    OFF["OfflineFirstCatalogRepository<br/>open, load, check"]
    HTTP["HttpCatalogRepository<br/>fetchCatalog (Text + Katalog)"]
    PARSE2["parseCatalog<br/>Struktur + Integritätsregeln"]
  end
  subgraph platform["src/platform"]
    STORE["catalogStore<br/>(IndexedDB)"]
    SWP["serviceWorker<br/>register, onUpdateReady, applyUpdate"]
    LIFE["lifecycle<br/>onResume, onOnline"]
    DOCT["documentTitle"]
  end
  subgraph sw["src/sw → dist/sw.js"]
    SWC["sw.ts + strategy.ts + precache.ts<br/>App-Shell cache first"]
  end
  DOMAIN2["src/domain<br/>designations.ts, filter.ts (system)"]
  STATE2 --> OFF --> HTTP --> PARSE2
  OFF --> STORE
  STATE2 --> LIFE
  UPD --> SWP -. postMessage SKIP_WAITING .-> SWC
  STL & NOT --> STATE2
  NOT --> UPD
  TITLE --> DOCT
  EQ & SYS --> DOMAIN2
```
| Baustein (neu/geändert) | Verantwortung | Darf nicht |
|---|---|---|
| `src/sw/` | App-Shell vorhalten und ausliefern, alte App-Caches löschen, auf `SKIP_WAITING` reagieren; Navigation `./?login` netzwerk-zuerst mit Shell-Rückfall und anschließendem `registration.update()`; Pfade unter `cdn-cgi/` nie aus dem Speicher (US-020) | Katalog abfangen, aus anderen Ordnern importieren (G12), fremde Ursprünge oder Nicht-GET abfangen |
| `src/catalog/offlineCatalogRepository.ts` | gespeicherten Stand zuerst, Hintergrundprüfung, Inhaltsvergleich, nur Geprüftes speichern | React, Browser-APIs außer `fetch` (über `HttpCatalogRepository`) |
| `src/platform/catalogStore.ts` | IndexedDB mit Zeitlimit, atomares Schreiben, wirft nie | Prüflogik |
| `src/platform/serviceWorker.ts` | Registrierung nach `load`, Update-Erkennung, Neuladen nach `controllerchange` | Oberfläche |
| `src/app/title/` | Seitentitel je Route und Zustand (US-014) | Texte im Code |
| `src/i18n/catalogText.ts` | Rückfall Katalogtexte Sprache → Deutsch → Kennung, mit `lang` (US-016) | Oberflächentexte |
| `src/domain/designations.ts` | Entsprechungen nach System gruppieren, Werkstoffe mit gleicher Bezeichnung finden (US-009) | React, Texte |

## 6. Laufzeitsicht

### 6.1 App-Start und Katalog laden (US-001 AK-1, AK-5, AK-7, AK-8; NFR-10)
```mermaid
sequenceDiagram
  actor U as Facharbeiter
  participant S as AppShell
  participant I as I18nProvider
  participant C as CatalogProvider
  participant R as HttpCatalogRepository
  participant H as Hosting
  U->>S: App öffnen (#/ oder #/material/id)
  S->>I: Sprache bestimmen (gespeichert → Gerät fr* → de), html lang setzen
  S->>C: Katalog anfordern
  C-->>U: Ladehinweis (aria-live)
  C->>R: load()
  R->>H: GET ./data/catalog.json (Zeitlimit 8 s)
  alt Erfolg und gültig
    H-->>R: JSON
    R-->>C: Catalog (parseCatalog)
    C-->>U: Liste sortiert bzw. Detail, oder „Katalog ist leer“
  else Netzfehler, HTTP-Fehler, Zeitlimit, Formatfehler
    R-->>C: CatalogLoadError
    C-->>U: Fehlermeldung + „Erneut versuchen“
    U->>C: Erneut versuchen
    C->>R: load()
  end
```

### 6.2 Suchen, filtern, Detail öffnen und zurück (US-002, US-003 AK-4)
```mermaid
sequenceDiagram
  actor U as Facharbeiter
  participant O as Übersicht
  participant RT as Router
  participant D as Domain (search/filter/sort)
  participant DV as Detailansicht
  U->>O: Suchbegriff / Gruppe / Element
  O->>RT: navigate(overview{q,group,element}, replace)
  O->>D: applyQuery(materials, query)
  D-->>O: Treffer (≤ 100 ms, NFR-06)
  O-->>U: Liste + Trefferzahl (aria-live)
  U->>O: Eintrag antippen
  O->>RT: Scrollposition sichern, navigate(detail{id}) (push)
  RT-->>DV: Route detail
  DV-->>U: Metadaten, Elementtabelle, Quelle, Demodaten-Hinweis
  U->>DV: Zurück (App-Schaltfläche oder Geste)
  DV->>RT: history.back()
  RT-->>O: Route overview mit Query aus Adresse
  O-->>U: gleiche Suche/Filter, Scrollposition wiederhergestellt
```

### 6.3 Sprache umstellen (US-004 AK-2, AK-5, AK-7, AK-8)
```mermaid
sequenceDiagram
  actor U as Facharbeiter
  participant L as Sprachumschalter
  participant I as I18nProvider
  participant P as PreferenceStore
  U->>L: Français wählen
  L->>I: setLanguage('fr')
  I->>P: set('lang','fr') (Fehler werden ignoriert)
  I->>I: document.documentElement.lang = 'fr'
  I-->>U: alle Texte und Zahlen neu gerendert, ohne Neuladen
```

### 6.4 Offline-Start (Release 2; US-005, US-006 AK-1–AK-6, AK-10, AK-11; NFR-12)
Ersetzt 6.1 ab Release 2; ohne gespeicherten Stand verhält sich die App wie in 6.1.
```mermaid
sequenceDiagram
  actor U as Facharbeiter
  participant B as Browser / Homescreen-App
  participant W as Service Worker
  participant C as CatalogProvider
  participant O as OfflineFirstCatalogRepository
  participant S as catalogStore (IndexedDB)
  participant H as Hosting
  U->>B: App öffnen (#/ oder #/material/id), Netz fehlt oder hängt
  B->>W: Navigation
  W-->>B: App-Shell aus Cache wk-app-<version> (cache first)
  B->>C: Start
  C->>O: open()
  O->>S: read() (Zeitlimit 1 s)
  alt gültiger Stand gespeichert
    S-->>O: text
    O->>O: parseCatalog(text)
    O-->>C: Snapshot origin=stored
    C-->>U: Liste bzw. Detail in ≤ 3 s
    C->>O: check() im Hintergrund (siehe 6.5)
  else nichts gespeichert, beschädigt oder unbekannte Hauptversion
    O->>S: clear() (falls beschädigt)
    O->>H: GET ./data/catalog.json (Zeitlimit 8 s)
    alt Erfolg und gültig
      H-->>O: Text
      O->>S: write() (Fehler ignoriert, AK-10)
      O-->>C: Snapshot origin=network
      C-->>U: Liste
    else Netzfehler, Zeitlimit, HTTP-, Formatfehler
      O-->>C: CatalogLoadError
      C-->>U: Fehlermeldung + „Erneut versuchen“ (≤ 10 s, NFR-10)
    end
  end
  Note over B,W: Ohne Service Worker (privater Modus, AK-3) lädt der Browser die Shell vom Netz; ohne Netz erscheint dann die Browser-Fehlerseite.
```

### 6.5 Katalog im Hintergrund aktualisieren und übernehmen (US-006 AK-7–AK-9, US-007, US-008 AK-1–AK-6; NFR-13)
```mermaid
sequenceDiagram
  actor U as Facharbeiter
  participant C as CatalogProvider
  participant O as OfflineFirstCatalogRepository
  participant S as catalogStore
  participant H as Hosting
  Note over C: Anstoß: Start aus Speicher, App wieder im Vordergrund (≤ 1× je 60 s), Ereignis „online“, „Auf Aktualisierung prüfen“
  C->>C: sync=checking
  C->>O: check()
  O->>H: GET ./data/catalog.json (cache: no-cache, Zeitlimit 8 s)
  alt Netzfehler oder Zeitlimit
    O-->>C: offline
    C-->>U: Statuszeile „Offline – gespeicherter Stand“ (aria-live polite)
  else HTTP-Fehler, Abbruch im Body, Formatfehler, andere Hauptversion
    O-->>C: failed (Speicher unverändert)
    C-->>U: nichts (Hintergrund) bzw. „Fehler beim Aktualisieren“ + „Erneut versuchen“ (manuell)
  else Text gleich gespeichertem Text
    O-->>C: unchanged
    C-->>U: kein Hinweis; manuell „Katalog ist aktuell“
  else gültig und anders
    O->>S: write() in einer Transaktion
    O-->>C: updated(snapshot)
    C->>C: pending=snapshot (angezeigter Stand bleibt)
    C-->>U: „Neuer Katalogstand verfügbar“ + „Jetzt anzeigen“
    U->>C: Jetzt anzeigen
    C->>C: state=pending, Filterwerte ohne Entsprechung zurücksetzen
    C-->>U: neuer Stand ohne Neuladen; Suche bleibt
  end
  Note over U,C: Ohne Aktion gilt der gespeicherte neue Stand beim nächsten Öffnen (6.4).
```

### 6.6 Neue App-Version (US-005 AK-4, US-008 AK-7–AK-9)
```mermaid
sequenceDiagram
  actor U as Facharbeiter
  participant A as App (serviceWorker-Port)
  participant W1 as Service Worker alt (aktiv)
  participant W2 as Service Worker neu
  participant H as Hosting
  A->>H: registration.update() bzw. Navigation prüft sw.js (no-cache)
  H-->>A: sw.js mit neuer Versionskennung
  A->>W2: install: App-Shell in wk-app-<neu> laden
  W2-->>A: wartet (W1 steuert weiter)
  A-->>U: „Neue Version verfügbar“ + „Jetzt neu laden“
  alt Nutzer wählt „Jetzt neu laden“
    U->>A: Jetzt neu laden
    A->>W2: postMessage SKIP_WAITING
    W2->>W2: activate: alte Caches wk-app-* löschen, clients.claim()
    W2-->>A: controllerchange
    A->>A: einmal neu laden (Sprache bleibt über PreferenceStore)
  else Nutzer arbeitet weiter
    Note over U,W1: keine automatische Aktualisierung
    U->>A: App vollständig beenden und neu öffnen
    W2->>W2: activate (keine Instanz von W1 mehr offen)
    W2-->>U: neue Version läuft
  end
```

### 6.7 Anmeldung nötig erkennen (US-020, ADR-0012; umgesetzt, Plan `docs/plan/US-020.md`)
Der Zugangsschutz (Cloudflare Access) liegt vor dem Hosting. Der Katalog wird mit `redirect: 'manual'` geladen; eine Weiterleitung (`opaqueredirect`), 401/403 oder eine HTML-Antwort gelten als `auth` und werden nie gespeichert. „Anmelden“ ist ein Link auf `./?login`, den der Service Worker als einzige Navigation netzwerk-zuerst beantwortet (Rückfall ohne Netz oder nach 8 s: App-Shell aus dem Cache). Pfade unter `cdn-cgi/` (z. B. der Rückweg `/cdn-cgi/access/authorized`, der das Sitzungs-Cookie setzt) beantwortet der Worker nie aus dem Speicher. Nach erfolgreicher Login-Navigation stößt er `registration.update()` an, weil WebKit die Update-Prüfung bei dieser Navigation nicht wiederholt. Dadurch kann nach der Anmeldung ein Mischfenster der Versionen entstehen: Der Hinweis „Neue Version verfügbar“ kann erscheinen, obwohl der neue Code schon läuft.
```mermaid
sequenceDiagram
  actor U as Facharbeiter
  participant C as CatalogProvider
  participant O as OfflineFirstCatalogRepository
  participant W as Service Worker
  participant Z as Zugangsschutz (Access)
  participant H as Hosting
  C->>O: check()
  O->>Z: GET ./data/catalog.json (redirect: manual, Zeitlimit 8 s)
  alt Sitzung abgelaufen: 302, 401/403 oder HTML
    Z-->>O: Weiterleitung bzw. Antwort ohne Katalog
    O-->>C: auth (Speicher unverändert)
    C-->>U: „Anmeldung nötig – gespeicherter Stand“ + Link „Anmelden“ (aria-live polite)
  else kein Netz
    O-->>C: offline (wie 6.5)
  end
  U->>W: Navigation ./?login
  alt Netz vorhanden
    W->>Z: fetch (netzwerk-zuerst)
    Z-->>U: 302 auf Anmeldeseite (fremder Ursprung), Einmalcode
    Z-->>U: Rückleitung auf ./?login mit Sitzungs-Cookie
    U->>H: index.html, sw.js-Prüfung (neue Version → 6.6)
    C->>C: Marker ?login entfernen, Start aus Speicher, check() → aktueller Stand (6.5)
  else kein Netz oder > 8 s
    W-->>U: App-Shell aus dem Cache
    C-->>U: „Offline – gespeicherter Stand“
  end
```
Ohne gespeicherten Katalog zeigt die Übersicht bzw. Detailansicht statt „Keine Verbindung“ die Meldung „Anmeldung nötig“ mit „Anmelden“ (US-020 AK-4).

## 7. Verteilungssicht
| Umgebung | Auslieferung | Zweck |
|---|---|---|
| Lokal / Agenten-Container | `npm run dev`, `vite preview` (Port 4173) | Entwicklung, E2E (Chromium; WebKit fehlt im Container) |
| CI (GitHub Actions) | Node aus `.nvmrc`, `npm ci`, `scripts/check.sh` mit `REQUIRE_CATALOG=1`, `E2E_REQUIRE_WEBKIT=1` | Nachweis aller Gates; deployt nicht |
| Vorschau (Cloudflare Pages) | Build je Pull Request/Branch (`npm run build` → `dist`), Vorschau-Adresse hinter Cloudflare Access (ADR-0012) | Sichtprüfung vor Freigabe 2 |
| Produktion (Cloudflare Pages) | Build aus `main` nach Merge des Release-PR, `https://<projekt>.pages.dev` (ADR-0008); davor der Zugangsschutz Cloudflare Access für Produktion und Vorschauen (ADR-0012, Einmal-PIN per E-Mail, dauerhaft) | Nutzung auf dem iPhone |

`dist/` enthält `index.html`, gehashte JS/CSS, `manifest.webmanifest`, Icons, `data/catalog.json` und `_headers` (Security- und Cache-Header für Cloudflare Pages; Stufe 40 prüft CSP-Gleichlauf mit der Meta-CSP). Alle Pfade relativ (`base: './'`), daher unabhängig vom Hosting-Pfad. HTTPS ist Voraussetzung für die Homescreen-App.

Ab US-023 zusätzlich `dist/build-id.json` (Build-Kennung: Commit, Version, verändert ja/nein; nicht vorgehalten, ADR-0013, Abschnitt 7.2).

Ab Release 2 zusätzlich `dist/sw.js` (ungehasht, Wurzel, `Cache-Control: no-cache`) mit eingebetteter Liste der vorzuhaltenden Dateien und Versionskennung. Auf dem Gerät: Cache Storage `wk-app-<version>` (App-Shell) und IndexedDB `werkstoffkompass` (Katalog). Jede Vorschau-Adresse ist ein eigener Ursprung mit eigenem Speicher. E2E-Offline-Tests laufen gegen einen eigenen Testserver (`e2e/support/app-server.ts`), der `dist/` mit den Headern aus `dist/_headers` ausliefert.

### 7.1 Auslieferung per GitHub Actions (ADR-0010, angenommen 2026-12-10; US-018 zurückgestellt, Projektabschluss 2026-12-29)
> **Angenommen, noch nicht umgesetzt.** Freigabe 1 durch den PO am 2026-12-10; gilt nach Umsetzung (Plan `docs/plan/hosting-actions.md`, Story US-018). Bis dahin beschreibt die Tabelle oben den Soll-Zustand nach ADR-0008; tatsächlich liefert Cloudflare seit dem Ausfall der Git-Anbindung nicht mehr aus.

| Umgebung | Auslieferung (vorgeschlagen) | Zweck |
|---|---|---|
| CI (GitHub Actions), Job `quality-gate` | bei jedem Push auf jeden Branch: `npm ci`, `scripts/check.sh`, `scripts/trace.sh`; lädt das geprüfte `dist/` als Artefakt hoch | Nachweis aller Gates |
| CI, Job `deploy` | nur nach grünem `quality-gate`, nur im eigenen Repository; `npm ci --prefix scripts/deploy` (Wrangler exakt), `wrangler pages deploy dist --branch <branch>`, danach Rauchtest (Header, `sw.js`, Katalog) | Auslieferung genau des getesteten Builds |
| Vorschau (Cloudflare Pages, Direct Upload) | Push auf Nicht-`main`-Branch → `https://<branch-kurz>.<projekt>.pages.dev` (Adresse in der Job-Zusammenfassung) | Sichtprüfung, iPhone-Handtest |
| Produktion (Cloudflare Pages, Direct Upload) | Push auf `main` (Merge des Release-PR) → `https://<projekt>.pages.dev` | Nutzung auf dem iPhone |

```mermaid
flowchart LR
  Dev["Push auf Branch"] --> QG["Job quality-gate<br/>scripts/check.sh"]
  QG -- grün --> ART[("Artefakt dist/")]
  QG -- rot --> STOP["keine Auslieferung"]
  ART --> DEP["Job deploy<br/>Wrangler + Secrets<br/>CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID"]
  DEP -- "--branch main" --> PROD["Produktion<br/><projekt>.pages.dev"]
  DEP -- "--branch andere" --> PREV["Vorschau<br/>&lt;branch&gt;.<projekt>.pages.dev"]
  DEP --> SMOKE["Rauchtest<br/>CSP, X-Frame-Options, sw.js, Katalog"]
```

Unverändert: Inhalt von `dist/` einschließlich `_headers`, Hash-Routing, Cache-Regeln. Neu: ein befristeter API-Schlüssel (nur „Cloudflare Pages – Edit“) als Repository-Secret, nur im Auslieferungsschritt.

#### 7.1.1 Überbrückung: Auslieferung aus der Cloud-Arbeitsumgebung (ADR-0011, angenommen 2026-12-10)
> **Angenommen (Freigabe 1 des PO, 2026-12-10).** Gilt nur, solange GitHub Actions nicht laufen (Befund 2026-12-10). Ende spätestens mit der ersten erfolgreichen Auslieferung per Actions; dann gilt wieder 7.1.

Der Supervisor führt in der Cloud-Session `scripts/deploy/gate.sh` aus (vollständige Prüfkette wie CI, Gate-Protokoll je Tree-Hash mit Prüfsumme `dist/`). Danach ruft er `scripts/deploy/deploy-local.sh --branch <branch>` auf. Das Skript prüft sauberen Baum, Protokoll, `dist/` und `HEAD == origin/<branch>` und nutzt dann dasselbe `deploy.sh` und `smoke.sh` wie der Workflow. Den API-Schlüssel setzt der Proxy der Umgebung als Netzwerk-Secret für `api.cloudflare.com` ein; Agent und Repository sehen ihn nicht. Vorschau: Arbeitsbranch, gleiche Alias-Adresse. Produktion: nach dem Merge (Freigabe 2) und zusätzlich nur nach ausdrücklicher Bestätigung des PO im Chat, mit `--branch main`.

```mermaid
flowchart LR
  S["Cloud-Session<br/>Stand gepusht"] --> G["gate.sh<br/>check.sh + trace.sh"]
  G -- grün --> P[("Gate-Protokoll<br/>Tree-Hash, Prüfsumme dist/")]
  G -- rot --> X["keine Auslieferung"]
  P --> L["deploy-local.sh<br/>Baum, Protokoll, dist/, origin"]
  L --> D["deploy.sh + smoke.sh<br/>(gemeinsam mit Workflow)"]
  D -- "Proxy setzt Schlüssel ein" --> CF["api.cloudflare.com"]
  CF --> PREV["Vorschau Arbeitsbranch"]
  CF -- "nur nach Bestätigung PO" --> PROD["Produktion main"]
```

### 7.2 Auslieferung vom Mac: nur passende Builds (ADR-0013, angenommen 2026-12-28, umgesetzt als US-023)
Solange GitHub Actions pausiert sind, liefert der PO nach dem Merge nach `main` (Freigabe 2) vom Mac aus, Schritt für Schritt nach `docs/manual/auslieferung-mac.md`. Das ist zugleich der einzige dokumentierte Notweg ohne Actions (ersetzt `wrangler login` mit direktem `wrangler pages deploy` aus ADR-0010). `deploy.sh` baut nie selbst. Es prüft den fertigen Build in `dist/` gegen den ausgecheckten Stand und bei der Produktion zusätzlich gegen `main` von GitHub. Dieselben Prüfungen gelten im Job `deploy` (GitHub Actions); dort ersetzt `GITHUB_SHA = HEAD` den Abgleich mit GitHub.

| Baustein | Aufgabe |
|---|---|
| `scripts/deploy/build-id.mjs` | einziges Modul für Format und Prüfung der Build-Kennung (`formatBuildId`, `parseBuildId`, `readGitState`), nur Node-Bordmittel; genutzt vom Build-Plugin und von `deploy.sh` |
| Build-Plugin in `vite.config.ts` | schreibt bei `npm run build` `dist/build-id.json` (`{"commit":…,"version":…,"dirty":…}`, ohne Zeitstempel, Pfad oder Namen); scheitert nie an fehlendem Git (`commit: null`) |
| `src/sw/precache.ts` | schließt `build-id.json` aus der Liste der vorgehaltenen Dateien aus; die Versionskennung in `sw.js` bleibt gleich, solange sich keine App-Datei ändert (ADR-0009, Änderung 2026-12-28) |
| `scripts/deploy/deploy.sh` + `deploy-lib.mjs` | Prüfungen vor jedem Aufruf von Wrangler (Diagramm), Zusammenfassung „Stand, Ziel, Abgleich“, `--commit-hash` = geprüfter `HEAD` |
| `docs/manual/auslieferung-mac.md` | Anleitung in acht festen Abschnitten; Stufe 29 prüft Aufbau, Pflichtbefehle und dass weder Schlüssel noch echte Repository-Adresse darin stehen |

Einstellung: `DEPLOY_MAIN_URL` als Umgebungsvariable auf dem Mac (einmalig in `~/.zshrc`, SSH-Adresse des Repositorys auf GitHub). Im Repository steht nur der Platzhalter `git@github.com:<owner>/<repo>.git`. Fehlt die Variable, bricht die Produktion ab; Vorschauen brauchen sie nicht.

```mermaid
flowchart LR
  GH[("GitHub<br/>main")] -- "git pull --ff-only<br/>$DEPLOY_MAIN_URL main" --> K["Klon auf dem Mac"]
  MIR[("lokaler Spiegel<br/>(kommt verzögert an)")] -. "nicht für die Auslieferung" .-> K
  K -- "npm run build" --> D[("dist/ mit<br/>build-id.json")]
  D --> S["scripts/deploy/deploy.sh<br/>Prüfungen ohne Notausgang"]
  GH -- "git ls-remote<br/>refs/heads/main" --> S
  S -- "alles passt" --> CF["Cloudflare Pages<br/>Direct Upload"]
  S -- "Abweichung" --> X["Abbruch,<br/>nichts hochgeladen"]
```

Laufzeitsicht der Prüfungen in `deploy.sh` (Meldungen M1 bis M8 und Zusammenfassung Z nach Plan `docs/plan/US-023.md`, Abschnitt 4):

```mermaid
flowchart TD
  S["deploy.sh"] --> A{"Secrets, DEPLOY_BRANCH,<br/>Wrangler, dist/index.html"}
  A -- fehlt --> X1["Abbruch (wie US-018)"]
  A --> G{"git vorhanden und<br/>Projektordner = Repository-Wurzel?"}
  G -- nein --> X2["Abbruch M3: kein Git-Repository"]
  G --> H{"HEAD = 40 Hex?"}
  H -- nein/Fehler --> X3["Abbruch M3b"]
  H --> B{"dist/build-id.json gültig?"}
  B -- nein --> X4["Abbruch M2: npm run build"]
  B --> N{"commit = null?"}
  N -- ja --> X5["Abbruch M3c: Build ohne Git"]
  N --> C{"commit = HEAD?"}
  C -- nein --> X6["Abbruch M1: beide Commits, npm run build"]
  C --> D{"Arbeitskopie verändert<br/>oder dirty im Build?"}
  D -- ja, Produktion --> X7["Abbruch M4"]
  D -- ja, Vorschau --> W["Warnung M4, weiter"]
  D -- nein --> P
  W --> P{"Produktion?"}
  P -- nein --> U
  P -- ja --> Q{"GITHUB_ACTIONS=true?"}
  Q -- ja --> R{"GITHUB_SHA = HEAD?"}
  R -- nein --> X8["Abbruch M8"]
  R -- ja --> U
  Q -- nein --> M{"DEPLOY_MAIN_URL gesetzt?"}
  M -- nein --> X9["Abbruch M5"]
  M --> L{"git ls-remote --exit-code URL refs/heads/main"}
  L -- Fehler/leer/kein Hash --> X10["Abbruch M6"]
  L --> E{"Hash = HEAD?"}
  E -- nein --> X11["Abbruch M7: beide Commits"]
  E -- ja --> U["Zusammenfassung: Commit, Version, Ziel, Abgleich"]
  U --> V["bestehender Ablauf: create_project, Subdomain,<br/>pages deploy --commit-hash HEAD"]
```

Ein fehlschlagender Git-Befehl gilt nie als bestanden (US-019); `deploy.sh` bleibt mit bash 3.2 und BSD-Werkzeugen verträglich (Stufe 16). Prüfkette: Stufe 29 (Selbsttests von `deploy.sh` in temporären Repositories mit lokalem Bare-Remote, Prüfung der Anleitung), Stufe 40 (`dist/build-id.json` gültig, `sw.js` ohne `build-id.json`).

## 8. Querschnittliche Konzepte
- **Fehlerbehandlung:** `CatalogLoadError` mit Art (`network`, `http`, `timeout`, `format`); dieselbe Fehleransicht in Übersicht und Detail (US-003 AK-9); React-Error-Boundary in der Shell zeigt eine allgemeine Fehlermeldung mit Neuladen.
- **Logging:** kein Fernlogging (kein eigener Server, keine personenbezogenen Daten in der App; der vorgeschaltete Zugangsschutz protokolliert beim Hoster, NFR-04); Fehler nur in die Browser-Konsole.
- **Sicherheit:** keine Secrets; Content-Security-Policy per `<meta>` (`default-src 'self'`, `base-uri 'self'`, keine Inline-Skripte) und als HTTP-Header aus `public/_headers` mit zusätzlich `frame-ancestors 'none'` u. a. (ADR-0008); kein `dangerouslySetInnerHTML`/`eval` (Guard G6); Abhängigkeits-Scan (Stufe 60).
- **Mehrsprachigkeit:** ADR-0003; Texte nur in `src/i18n/locales/`, Zahlen nur über `format.ts`, `html lang` je Sprache.
- **Gestaltung:** iOS-Stil, Systemschrift, Farben/Schriften nur als Tokens aus `src/styles/theme.css`; hell/dunkel nach Systemeinstellung (ADR-0007).
- **Barrierefreiheit:** semantisches HTML (Liste mit Links je Eintrag, `table` mit `th scope`, native `select`/`input type=search` mit sichtbaren Labels), `aria-live` für Ladehinweis und Trefferzahl, Fokus auf Seitenüberschrift nach Routenwechsel, Touch-Ziele ≥ 44 × 44 px mit ≥ 8 px Abstand, Kontrast ≥ 4,5:1 in hellem und dunklem Modus, Safe-Area-Ränder.
- **Konfiguration:** `VITE_CATALOG_URL` (optional), Beispiel in `.env.example`.
- **Tests:** Erwartungen aus Katalog und Fixtures ableiten (Anzahl, Gruppen, Elemente), nie fest kodieren; Fixtures in `src/test/fixtures/`.
- **Offline und Aktualisierung (Release 2, ADR-0009):** App-Version und Katalogstand sind getrennt; nie automatisches Neuladen; ein neuer Katalog gilt erst nach „Jetzt anzeigen“ oder beim nächsten Öffnen; nur geprüfte Kataloge werden gespeichert. „Offline“ heißt: die letzte Katalogprüfung scheiterte an der Verbindung (kein `navigator.onLine`, Guard G13).
- **Katalogtexte (Release 2, US-016):** `catalogText` mit Rückfall Sprache → Deutsch → Kennung/Symbol und `lang` am Element; nie ein technischer Schlüssel in der Oberfläche.
- **Seitentitel (Release 2, US-014):** zentral aus Route und Zustand, Namensraum `title`.
- **Datenqualität (Release 2, US-015):** Integritätsregeln gleichlaufend in `parseCatalog` und Stufe 26 (Regelkennungen, `invalid-rule-*`), Lieferregeln nur in Stufe 26 (`delivery-invalid-*`).

## 9. Architekturentscheidungen
| ADR | Titel | Status |
|---|---|---|
| [0001](adr/0001-plattform-und-stack.md) | Plattform und Stack | angenommen |
| [0002](adr/0002-katalogformat-und-datenzugriff.md) | Katalogformat, Schema-Validierung, Datenzugriff | angenommen |
| [0003](adr/0003-mehrsprachigkeit.md) | Mehrsprachigkeit | angenommen |
| [0004](adr/0004-routing-statisches-hosting.md) | Routing auf statischem Hosting | angenommen |
| [0005](adr/0005-erweiterungspfad-nativ.md) | Erweiterungspfad nativ | angenommen |
| [0006](adr/0006-pruefkette-und-testbrowser.md) | Prüfkette und Test-Browser | angenommen |
| [0007](adr/0007-gestaltung-design-tokens-dunkelmodus.md) | Gestaltung, Design-Variablen, Dunkelmodus | angenommen |
| [0008](adr/0008-hosting-cloudflare-pages.md) | Hosting auf Cloudflare Pages | angenommen |
| [0009](adr/0009-offline-und-aktualisierung.md) | Offline-Nutzung und Aktualisierung | angenommen (Ausschlussliste um `build-id.json` ergänzt durch 0013) |
| [0010](adr/0010-auslieferung-per-github-actions.md) | Auslieferung zu Cloudflare Pages per GitHub Actions und Wrangler | **angenommen** (Freigabe 1 PO, 2026-12-10; löst den Auslieferungsweg aus 0008 ab; Wrangler-Angaben und Notweg ersetzt durch 0013) |
| [0011](adr/0011-ueberbrueckung-auslieferung-aus-cloud-umgebung.md) | Überbrückung: Auslieferung aus der Cloud-Arbeitsumgebung per Wrangler (Direct Upload) | angenommen (ergänzt 0010, solange GitHub Actions nicht laufen) |
| [0012](adr/0012-zugangsschutz-cloudflare-access.md) | Zugangsschutz per Cloudflare Access (Login mit E-Mail-Einmalcode) | **angenommen** (Freigabe 1 PO, 2026-12-15; ersetzt in 0008 „öffentlich erreichbar“) |
| [0013](adr/0013-auslieferung-build-kennung-und-abgleich-main.md) | Auslieferung nur passender Builds: Build-Kennung und Abgleich mit `main` von GitHub | **angenommen** (Freigabe 1 PO, 2026-12-28; ergänzt 0010 und 0009; US-023) |

Änderungen „Release 2“ (je als eigener Abschnitt am Ende, Status angenommen mit Freigabe 1 am 2026-12-10): 0001 (Service Worker), 0002 (Laufzeitprüfung, Liefer- vs. Integritätsregeln), 0003 (Rückfall Katalogtexte, Datum, Titel, Prüfung Französisch), 0004 (`system`, Seitentitel), 0005 (neue Ports), 0006 (WebKit und Service Worker, neue Stufen), 0008 (`/sw.js`, `worker-src`).

## 10. Qualitätsanforderungen (Szenarien)
| Qualitätsziel | Szenario | Nachweis |
|---|---|---|
| 1 Funktionale Eignung | Jedes AK von US-001…US-004 hat einen Test mit `US-xxx/AK-n` | `scripts/trace.sh` (Stufe 70) |
| 2 Wartbarkeit | Ein Entwickler ergänzt Italienisch nur durch `locales/it/*.json` + Lock; Prüfkette zeigt fehlende Schlüssel | Stufe 25, Test mit Dummy-Sprache (NFR-11) |
| 2 Wartbarkeit | Der Katalog wird später von einem Server geliefert; nur eine neue `CatalogRepository`-Implementierung entsteht | Guards G2/G5, ADR-0002 |
| 3 Sicherheit | Eine Abhängigkeit erhält eine kritische Schwachstelle; das Gate wird rot | Stufe 60 |
| Effizienz | Erstes Laden über 1,6 Mbit/s / 150 ms zeigt die Liste in ≤ 3 s; Bundle ≤ 500 KB gzip | Stufe 40, E2E-Ladetest |
| Zuverlässigkeit | Katalog-Anfrage hängt; nach 8 s erscheint die Fehlermeldung | Unit-Test mit Fake-Timern, E2E mit blockierter Route |
| Zuverlässigkeit (R2, NFR-12) | Nach einmaligem Öffnen mit Netz wird das Netz getrennt; Neuladen und Deep Link zeigen Liste bzw. Detail in ≤ 3 s | E2E mit Testserver (Netz „down“) in Chromium und WebKit, iPhone-Handtest Flugmodus |
| Zuverlässigkeit (R2, NFR-13) | Der Server liefert mitten im Laden abgebrochen, HTTP 500 oder einen ungültigen Katalog; gespeicherter und angezeigter Stand bleiben unverändert | Unit-Tests `OfflineFirstCatalogRepository`, E2E mit Katalog-Modi des Testservers |
| Wartbarkeit (R2, NFR-14) | Eine neue Datenregel kommt in den Liefervertrag; ohne `invalid-rule-*`-Fixture und Parser-Regel wird die Prüfkette rot | Selbsttest `DATA_RULES`, Unit-Test aller `invalid-*.json` |
| Sicherheit (R2) | Eine Workflow-Datei verweist auf `actions/checkout@v4`; die Prüfkette wird rot | Stufe 28 |

## 11. Risiken und technische Schulden
| Risiko | Gegenmaßnahme |
|---|---|
| WebKit im Container nicht verfügbar; Safari-Eigenheiten fallen spät auf | WebKit-Pflicht in CI, Handtest auf iPhone vor Release (ADR-0006); seit Ende Release 1 läuft WebKit auch lokal, Gate „WebKit vor jedem Push“ |
| (R2) Fehlerhafter Service Worker hält eine alte App fest oder liefert gemischte Stände | kleine, unit-getestete Strategie; Versionskennung aus Inhalt; alte Caches werden bei Aktivierung gelöscht; jede Auslieferung erzeugt neue `sw.js`; E2E für Versionswechsel; iPhone-Handtest je Offline-Story |
| (R2) Playwright-WebKit ≠ iOS Safari (Homescreen-Lebenszyklus, Datenlöschung durch iOS) | iPhone-Handtest Pflicht für US-005 bis US-008; AK für „kein gespeicherter Stand“ (US-006 AK-5, AK-10) |
| (R2) IndexedDB hängt oder ist gesperrt (Safari, privater Modus) | Zeitlimit 1 s, Port wirft nie, Rückfall auf Laden vom Server |
| (R2) Neue Schema-Hauptversion auf dem Server bei alter App | alte App bleibt beim gespeicherten Stand; Liefervertrag: Hauptversion erst nach passender App-Version ausliefern |
| (R2) Vite 8 bündelt den Worker nicht als eigenständige Datei | Stufe 40 prüft „kein import“; Ausweichweg zweiter Build-Lauf (ADR-0009) |
| (R2) Cloudflare-Weiterleitung `/index.html` → `/` | Shell als `./` vorhalten (ADR-0008, Änderung R2) |
| (Vorschlag ADR-0010) Git-Integration von Cloudflare Pages ausgefallen – keine Auslieferung | Auslieferung per GitHub Actions und Wrangler mit befristetem, minimalem Schlüssel; Rückfall: Auslieferung von Hand durch den PO (Plan `hosting-actions.md`) |
| (Vorschlag ADR-0011) GitHub Actions starten nicht; Überbrückung aus der Cloud-Session: Schlüssel für alle Prozesse der Umgebung über den Proxy nutzbar; Proxy könnte das Upload-JWT ersetzen | eigener, minimaler, kurz befristeter Schlüssel; Gate-Protokoll je Tree-Hash; Produktion nur nach Bestätigung des PO; Spike S1/S2 vor der Umsetzung; Rückfall R1 (Mac des PO) oder Warten; Ende mit erster erfolgreicher Actions-Auslieferung |
| (ADR-0013) `DEPLOY_MAIN_URL` zeigt auf eine falsche Quelle (z. B. den verzögerten Spiegel); der Abgleich mit `main` bestätigt dann einen veralteten Stand | Anleitung mit Warnung bei der Einrichtung; `deploy.sh` nennt die verwendete Adresse vor dem Upload (Zusammenfassung Z); Handtest des PO. Keine Beschränkung auf `github.com`, weil sie eine Testumgehung im Skript bräuchte |
| (ADR-0013) Wer auf dem Mac `GITHUB_ACTIONS=true` setzt, überspringt den Abgleich mit `main` von GitHub | Build muss trotzdem zu `HEAD` und `GITHUB_SHA` passen; die Anleitung nennt den Weg nicht; Review |
| (ADR-0013) Echte bash 3.2 läuft nur auf dem Mac; Linux-Tests bilden sie nicht vollständig ab | Stufe 16 (Verträglichkeit), Selbsttests mit fehlschlagendem `git` (US-023/AK-11), Handtest des PO bei der ersten Auslieferung vom Mac |
| (R2, ADR-0012) Abgelaufene Anmeldung beim Zugangsschutz wird als „Offline“ gezeigt, App- und Katalogstand bleiben stehen | US-020: Erkennung `auth` (Weiterleitung, 401/403, HTML), Hinweis mit „Anmelden“, Navigation netzwerk-zuerst; Handtest H8 |
| Demodaten fachlich ungenau oder Lizenzlage unklar | nur öffentlich zugängliche Angaben, Quelle je Werkstoff, Hinweis „Demodaten ohne Gewähr“ (US-003 AK-7), fachliche Stichprobe durch den PO |
| Französische Texte maschinennah | Status `beta` im Sprachregister, fachliche Prüfung durch einen Menschen offen |
| Guards sind heuristisch (grep) | Ausnahmen nur mit `guard-ignore`-Kommentar, Review prüft |
| Ohne Service Worker kein Offline | Release 1 bewusst; ab Release 2 durch ADR-0009 abgelöst. Bleibt gültig für Browser ohne Service Worker (privater Modus): dort wie Release 1 (US-005 AK-3) |

## 12. Glossar
| Begriff | Bedeutung |
|---|---|
| Werkstoffnummer | genormte Nummer, z. B. `1.4301`; bei Aluminium EN-AW-Nummer (`EN AW-6082`) |
| Kurzname | genormte Kurzbezeichnung, z. B. `X5CrNi18-10` |
| Vergleichsbezeichnung | Bezeichnung in anderem System, z. B. AISI 304 |
| Gehalt | Massenanteil eines Legierungselements in %; Bereich, Maximum, Minimum, fester Wert oder Rest (Basiselement) |
| Katalogvertrag | `schemas/catalog/v1/catalog.schema.json`, versioniert über `schemaVersion` |
| Namensraum (i18n) | eine Textkatalog-Datei je Baustein, z. B. `overview.json` |
| Lock (i18n) | generierte Datei mit Hash des deutschen Quelltexts je übersetztem Schlüssel; erkennt veraltete Übersetzungen |
| Design-Variable (Token) | semantische CSS-Variable für Farbe/Schrift, z. B. `--color-label`; einzige Quelle für Gestaltung |
| Guard | billige grep-Prüfung in Stufe 15, die bekannte Fehlmuster verhindert |
| App-Shell | alle Dateien, die die App ohne Katalog zum Starten braucht (`./`, `assets/*`, Manifest, Symbole); vom Service Worker vorgehalten |
| Katalogstand | Datum der Datenfassung (`catalogVersion`) des angezeigten Katalogs; „neuer Stand“ = anderer Inhalt, nicht nur anderes Datum |
| Entsprechung | Vergleichsbezeichnung in einem anderen Normsystem (AISI, UNS, AA); Näherung ohne Gewähr, keine Gleichwertigkeitsaussage |
| Integritätsregel / Lieferregel | Datenregel, die App und Prüfkette gleichermaßen prüfen / Regel nur für Lieferungen (Prüfkette) |
| Build-Kennung | `dist/build-id.json` mit Commit, Version und „verändert“ (`dirty`) des Builds; `deploy.sh` vergleicht sie vor dem Upload mit dem ausgecheckten Stand (ADR-0013) |
