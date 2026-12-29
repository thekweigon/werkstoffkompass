# Werkstoffkompass

> **Abgeschlossen.** Der Werkstoffkompass ist ein abgeschlossenes Begleitprojekt zum Buch. Er wird nicht weiterentwickelt; das Repository ist archiviert (nur lesbar). Release 2 (Nutzung ohne Netz, Normvergleich) ist fertig und hier enthalten. Letzter Stand: [Release 0.3.1](docs/releases/0.3.1.md).

**English:** [README.en.md](README.en.md) – the Material Compass and all project documents in English.

Mobile Nachschlage-App für Facharbeiter der Metallverarbeitung: genormte Werkstoffe (Stähle, nichtrostende Stähle, Aluminiumlegierungen) mit Norm, Vergleichsbezeichnungen und Legierungselementen samt Gehalt, durchsuchbar und filterbar, auf Deutsch, Französisch und Englisch, barrierefrei. Release 1 ist eine statische Web-App (PWA) für das iPhone mit Demodaten. Vision: [docs/vision.md](docs/vision.md).

Bedienung: [docs/manual/bedienung.md](docs/manual/bedienung.md)

## Zum Buch

Dieses Repository ist das **Begleit-Repo** zum Buch „Deine KI Software Fabrik“. Es enthält den echten Werkstoffkompass, den ein KI-Agenten-Team gebaut hat, während das Buch entstand – mit Vision, Stories, Architekturentscheidungen, Plänen, Prüfkette und Code. Die leere Fabrik, aus der du dein eigenes Projekt anlegst, ist die Vorlage `software-fabrik`.

> **Tipp:** Lies den Werkstoffkompass nicht wie Code. Lies ihn wie eine Akte. Die Story-Dateien zeigen jede Entscheidung mit Datum, das Bautagebuch erzählt, was an welchem Tag passiert ist.

**Wo du was findest**

| Du suchst …                                     | Ort im Begleit-Repo                                                                                            | Kapitel  |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | -------- |
| die Hausordnung des Teams                       | [`CLAUDE.md`](CLAUDE.md)                                                                                       | 7        |
| das Playbook für den Product Owner              | [`docs/playbook-product-owner.md`](docs/playbook-product-owner.md)                                             | 3, 16    |
| die Vision                                      | [`docs/vision.md`](docs/vision.md)                                                                             | 8        |
| Features und Stories                            | [`docs/features/`](docs/features/), [`docs/stories/`](docs/stories/)                                           | 9        |
| Qualitätsanforderungen                          | [`docs/nfr.md`](docs/nfr.md), [`docs/quality-goals.md`](docs/quality-goals.md)                                 | 9, 10    |
| Architektur und Entscheidungen                  | [`docs/architecture/arc42.md`](docs/architecture/arc42.md), [`docs/architecture/adr/`](docs/architecture/adr/) | 10       |
| die Arbeitspläne je Story                       | `docs/plan/US-*.md`                                                                                            | 10, 11   |
| die Statusübersicht                             | [`docs/plan/STATUS.md`](docs/plan/STATUS.md)                                                                   | 11       |
| den Liefervertrag und die Quellen der Demodaten | [`docs/data/`](docs/data/)                                                                                     | 11, 12   |
| die Prüfkette                                   | [`scripts/check.sh`](scripts/check.sh)                                                                         | 11       |
| die Bedienungsanleitung                         | [`docs/manual/`](docs/manual/)                                                                                 | 12, 13   |
| Release Notes und Änderungen                    | [`CHANGELOG.md`](CHANGELOG.md)                                                                                 | 13       |
| Bautagebuch und Rohtexte der Briefings          | [`docs/briefings/`](docs/briefings/)                                                                           | 7–14     |
| die Vorlagen aus Anhang A                       | [`docs/vorlagen/`](docs/vorlagen/)                                                                             | Anhang A |

**Demodaten:** Der Katalog enthält Demodaten, keine echten Normdaten. Die Werte sind zum Ausprobieren gedacht und ersetzen keine Norm; sie stehen unter CC0 1.0 (Quellen und Bedingungen: [docs/data/katalog-quellen.md](docs/data/katalog-quellen.md)).

**Adressen:** In der Doku stehen Platzhalter wie `<projekt>.pages.dev` statt echter Adressen. Die Installationen des Autors sind geschützt und nicht öffentlich erreichbar.

**Lizenz:** MIT, siehe [LICENSE](LICENSE). Du darfst das Repository kopieren, verändern und für eigene Zwecke nutzen.

**Hinweise für Leser des Buchs**

- **Kapitel 13:** Die App unter `werkstoffkompass.pages.dev` liegt hinter einer Anmeldung und ist nicht öffentlich. Zum Ausprobieren startest du sie lokal (Node.js 22): `npm ci`, dann `npm run build && npm run preview`, dann die angezeigte Adresse im Browser öffnen.
- **Kapitel 17:** Release 2 ist fertig und hier enthalten: Nutzung ohne Netz, Entsprechungen und Normvergleich, geprüfte Katalogtexte. Der Stand danach: Englisch als dritte Sprache (0.3.0) und das Abschluss-Release 0.3.1.
- **Kapitel 11 und Anhang A16:** Die ursprünglichen Commits (z. B. T1 bis T7) sind hier nicht enthalten. Den Ablauf zeigen das Bautagebuch, die Arbeitspläne in `docs/plan/` und die Story-Dateien in `docs/stories/`.

## Stack

React 19, TypeScript, Vite, Tailwind CSS 4. Laufzeitabhängigkeiten nur `react` und `react-dom`; Router, i18n und Service Worker sind eigener Code (Entwicklungsabhängigkeit `fake-indexeddb` nur für Tests). Tests: Vitest (Einheit/Komponenten), Playwright mit axe (E2E, Barrierefreiheit). Begründung: [ADR-0001](docs/architecture/adr/0001-plattform-und-stack.md).

## Voraussetzungen

- Node.js 22 (Version steht in `.nvmrc`, z. B. `nvm use`)
- npm
- Für die E2E-Tests: Browser von Playwright (`npx playwright install --with-deps chromium webkit`). Ohne WebKit läuft lokal nur Chromium; WebKit ist in der CI Pflicht ([ADR-0006](docs/architecture/adr/0006-pruefkette-und-testbrowser.md)).

## Befehle

| Zweck                                            | Befehl                                               |
| ------------------------------------------------ | ---------------------------------------------------- |
| Abhängigkeiten installieren                      | `npm ci`                                             |
| Entwicklungsserver                               | `npm run dev`                                        |
| Produktions-Build nach `dist/`                   | `npm run build`                                      |
| Build lokal ansehen                              | `npm run preview`                                    |
| Einheitstests                                    | `npm test`                                           |
| Lint                                             | `npm run lint`                                       |
| E2E-Tests                                        | `npx playwright test`                                |
| Gesamte Prüfkette (Gate)                         | `scripts/check.sh`                                   |
| Einzelne Stufen / Liste                          | `scripts/check.sh 10 25` / `scripts/check.sh --list` |
| Rückverfolgbarkeit Story/Akzeptanzkriterium/Test | `scripts/trace.sh`                                   |

Die Prüfkette (`scripts/check.d/`) umfasst Lint, Guards, Typprüfung, Übersetzungen, Katalog, Einheitstests, Build-Größe, E2E, Audit und Rückverfolgbarkeit. Die CI (`.github/workflows/ci.yml`) führt sie bei jedem Pull Request aus.

Neue Stufen und Regeln seit Release 2:

| Stufe / Regel        | Zweck                                                                                                                                                                                                                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 27 `27-assets.sh`    | Prüft Manifest und Symbole (ADR-0007): getrennte `maskable`-Symbole in 192 und 512 px (kein „any maskable“), Hintergrund ohne transparenten Rand, Bildmarke innerhalb der Schutzzone (zentraler Kreis, 80 % der Kantenlänge), `apple-touch-icon-180.png` quadratisch ohne Transparenz.                   |
| 28 `28-workflows.sh` | Prüft, dass jede Angabe `uses:` unter `.github/workflows/` auf einen vollständigen Commit-SHA (40 Hexzeichen, optional mit Versionskommentar) zeigt; lokale Verweise `./…` sind ausgenommen. Ein Tag oder Branch lässt die Stufe mit Datei und Zeile scheitern und blockiert damit den Merge (ADR-0008). |
| Guard G14 (Stufe 15) | Katalogtexte (Gruppen-, Elementnamen) nur über `catalogText`/`useCatalogText`; kein Literal `catalog:…` außerhalb von `src/i18n/` (ADR-0003).                                                                                                                                                            |

Aufruf: `scripts/check.sh 15 27 28`.

### Prüfkette lokal auf macOS (US-019)

**Voraussetzungen:** Die vorinstallierte bash 3.2 von macOS genügt; eine neuere bash (z. B. per Homebrew) ist nicht nötig. Die Skripte unter `scripts/` nutzen nur bash-3.2- und BSD-verträgliche Werkzeuge. Benötigt werden:

- Node.js in der Projektversion (22, siehe `.nvmrc`) und npm; danach einmal `npm ci` (und `npm ci --prefix scripts/deploy` für Stufe 29, falls dort noch keine `node_modules` liegen).
- Die Playwright-Browser: `npx playwright install --with-deps chromium webkit`. Ohne WebKit läuft Stufe 50 nur mit Chromium und weist darauf hin; mit `E2E_REQUIRE_WEBKIT=1` wird ein fehlendes WebKit zum Fehler.
- Für Stufe 60 (`npm audit`) eine Netzverbindung.
- Weitere Werkzeuge wie `jq`, GNU-`sed` oder GNU-`coreutils` braucht die Prüfkette nicht.

**Was seit US-019 gilt:**

- **Stufe 16 (`16-compat.sh`)** prüft die Skripte unter `scripts/` (ohne `node_modules`) und schlägt fehl, sobald ein Skript ein Bash-4- oder GNU-only-Konstrukt enthält, z. B. `mapfile`, `declare -A`, `${var,,}`, `xargs -r`, `sed -i` ohne angehängtes Suffix (auch `sed -i ''` und `--in-place`), `grep -P`, `readlink -f`, `date -d`, `stat -c`, `sha256sum`, `timeout`. Die Meldung nennt Datei, Zeile und Konstrukt. Zulässige Schreibweisen sind z. B. eine `while read`-Schleife, `sed -i.bak` (einzige auf beiden Systemen lauffähige Form), `shasum -a 256`. Eine Ausnahme ist nur in derselben Zeile mit `# compat-ignore: <Grund>` möglich; ein leerer Grund schlägt fehl. Die Prüfung arbeitet zeilenweise per Muster; Fundstellen in Zeichenketten sind daher möglich (Fehlalarm), dann `# compat-ignore: <Grund>` setzen. Dieselbe Stufe führt die Selbsttests der Prüfkette aus (Guards mit Positivkontrolle, leere Dateiliste, abbrechende Stufen).
- **Stufe 15 (Guards)** meldet rot, wenn die Dateiliste einer Regel trotz vorhandener Quelldateien leer bleibt, statt die Regel als bestanden zu werten.
- **Jede Stufe meldet bei einem Abbruch rot** (`set -e` und Fehlerhinweis in `scripts/check.d/lib/common.sh`): Ein unerwartet scheiternder Befehl bricht die Stufe mit „Abbruch“ ab, `scripts/check.sh` endet mit Status ≠ 0, und keine Stufe meldet ✅, die nicht vollständig lief. Nur das bewusste Überspringen (`skip`, „übersprungen“, ADR-0006) bleibt erlaubt.
- **`scripts/trace.sh`** bricht ab (rot), wenn keine Git-Arbeitskopie vorliegt, ein Werkzeug scheitert oder eine Story keinen `status:` hat; das ist gewollt („nie falsch grün“). Getrackte, aber gelöschte Testdateien werden übersprungen.
- **`CHECK_DIR`** richtet `scripts/check.sh` auf ein anderes Stufenverzeichnis. Die Variable ist nur für die Selbsttests gedacht; im Alltag nicht setzen.

**Maßgeblicher Lauf (Entscheidung PO, 2026-12-12):** Maßgeblich für Push und Auslieferung ist der vollständige grüne Lauf unter Linux (Container bzw. CI) auf genau dem Commit, der ausgeliefert wird. Bei jeder Auslieferung wird dieser Commit-Hash genannt, damit er mit dem Mac-Build verglichen werden kann. Der Lauf auf dem Mac ist eine zusätzliche Sicht: Er muss ohne falsches Grün durchlaufen, und rot dürfen nur die unten aufgeführten bekannten Ausnahmen sein. Alles andere Rote ist ein echter Fehler.

**Bekannte Ausnahmen auf macOS (WebKit, Projekt `webkit-iphone`):** WebKit unter macOS zeichnet ein `<select>` nativ 25 px hoch, auch wenn die App `min-h-tap` (44 px) setzt. Deshalb scheitern dort Touch-Ziel-Tests, die die Übersicht mit den Filter-Auswahlfeldern (Werkstoffgruppe, Element, Normsystem) prüfen. Unter Linux (Container, CI) tritt das nicht auf; das Projekt `chromium-iphone` ist nicht betroffen. Betroffen sind Tests, die `expectTouchTargets` (`e2e/support/touch-targets.ts`, prüft alle `select` der Seite auf ≥ 44 px) auf einer Seite mit Filter-Auswahlfeldern aufrufen oder ein `select` ausmessen; die Liste unten gibt den bestätigten Stand. Der Sprachumschalter besteht aus Schaltflächen, nicht aus einem `<select>`; Detailseiten haben kein `<select>`.

Stand: bestätigt im Mac-Lauf vom 2026-12-12 auf 4ed5bcb. Dort waren genau 22 Tests rot, alle im Projekt `webkit-iphone`. Alles andere war grün; neue rote Tests außerhalb dieser Liste sind echte Fehler.

| Spec-Datei                           | Testname (Muster)                                                                             | Anzahl | Grund (aus dem Code)                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------ | --------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `e2e/us-001-overview.spec.ts`        | `US-001/AK-10: touch targets and no horizontal scroll at <320\|375\|430> px`                  | 3      | `expectTouchTargets` auf der Übersicht, Filter-`select` 25 px                                                                                                                                                                                                                                                                                                                                               |
| `e2e/us-001-catalog.spec.ts`         | `US-001/AK-10: real catalog at <320\|375\|430> px: no horizontal scroll, targets >= 44 px`    | 3      | wie oben                                                                                                                                                                                                                                                                                                                                                                                                    |
| `e2e/us-002-search-filter.spec.ts`   | `US-002/AK-10: touch targets at <320\|375\|430> px (<de\|fr>)`                                | 6      | wie oben                                                                                                                                                                                                                                                                                                                                                                                                    |
| `e2e/us-004-header-overflow.spec.ts` | `US-004/AK-10: no horizontal page overflow at 320 px, <120\|200> % text, overview (<de\|fr>)` | 2      | Der Test prüft erst den waagerechten Überlauf (`horizontalOverflow`) und am Ende `expectTouchTargets` auf der Übersicht, also auch die Filter-`select`. Welche der beiden Prüfungen im Mac-Lauf auslöst, geht aus dem Code nicht hervor; die Ansicht `detail` (kein `select`) ist grün. Die Fehlermeldung des Mac-Laufs klärt das. Schwankt auf dem Mac: im zweiten Mac-Lauf (3225a8e) nur fr rot, de grün. |
| `e2e/us-010-system-filter.spec.ts`   | `US-010/AK-9: system filter is at least 44 px at <320\|375\|430> px (<de\|fr>)`               | 6      | misst das Normsystem-`select` direkt (Höhe ≥ 43,5 px)                                                                                                                                                                                                                                                                                                                                                       |
| `e2e/offline-us-008.spec.ts`         | `US-008/AK-10: touch targets >= 44 px, nothing covered, notices in the page flow (<de\|fr>)`  | 2      | `expectTouchTargets` auf der Seite mit allen Hinweisen und den Filter-`select`                                                                                                                                                                                                                                                                                                                              |

Nicht rot waren im Mac-Lauf, obwohl sie ebenfalls Touch-Ziele prüfen: `US-004/AK-10: switcher touch geometry`, `US-007/AK-8` (Statuszeile, auch offline) und die übrigen `US-008/AK-10`-Tests (Breiten mit Text 200 %).

Nicht betroffen sind Touch-Ziel-Tests auf Detailseiten (`US-003/AK-10`, `US-009/AK-4`), weil dort kein `<select>` steht.

Der frühere sprachabhängige Einheitstest, der auf dem Mac rot war, ist mit US-004 behoben und steht nicht auf der Liste.

### Actions aktualisieren (per Commit-SHA gepinnt)

Gepinnte Actions erhalten Sicherheitsupdates nicht automatisch. Deshalb je Release (Prüfpunkt in der Release-Checkliste, [Playbook](docs/playbook-product-owner.md)):

1. Neueste Version ermitteln, z. B. `git ls-remote https://github.com/actions/checkout 'refs/tags/v4*'`. Bei annotierten Tags die Zeile mit `^{}` verwenden; sie nennt den Commit.
2. In `.github/workflows/*.yml` die SHA ersetzen und den Versionskommentar anpassen: `uses: actions/checkout@<40-stellige-SHA> # v4.x.y`.
3. `scripts/check.sh 28` ausführen und den Pull Request von der CI prüfen lassen.
   Neue Workflow-Dateien dürfen nur gepinnte Verweise enthalten.

## Offline und Aktualisierung (Service Worker)

Entscheidung und Einzelheiten: [ADR-0009](docs/architecture/adr/0009-offline-und-aktualisierung.md). Kurz:

- **Zwei getrennte Stände:** Der Service Worker hält nur die App-Oberfläche (Cache `wk-app-<version>`). Den Katalog lädt, prüft und speichert die App selbst in IndexedDB (`src/platform/catalogStore.ts`, `src/catalog/offlineCatalogRepository.ts`); ein Katalogwechsel lädt die App nie neu, eine App-Aktualisierung löscht den Katalog nie.
- **Quelle** `src/sw/` (`sw.ts` Verdrahtung, `strategy.ts` und `precache.ts` reine, getestete Funktionen). Nur Importe aus `src/sw/` (Guard G12), damit `dist/sw.js` eine eigenständige Datei bleibt.
- **Build:** Das Plugin `werkstoffkompass-sw` in `vite.config.ts` bündelt `src/sw/sw.ts` nach dem Hauptbuild als `dist/sw.js` (ungehasht, Wurzel) und setzt die Liste der vorzuhaltenden Dateien samt Versionskennung ein (alle Dateien in `dist/` außer `_headers`, `sw.js`, `data/**`). Die Registrierung gibt es nur im Produktions-Build; `npm run dev` läuft ohne Service Worker. Zum Ausprobieren: `npm run build && npm run preview`.
- **`public/_headers`:** `/sw.js` mit `Cache-Control: no-cache`, damit neue Versionen gefunden werden; die CSP enthält `worker-src 'self'`. Stufe 40 prüft beides.
- **Update-Ablauf:** Der Browser prüft `sw.js` bei jeder Navigation, zusätzlich beim Zurückkehren in die App (höchstens einmal je 60 s). Ein wartender neuer Worker erzeugt den Hinweis „Neue Version verfügbar“; „Jetzt neu laden“ sendet `SKIP_WAITING`. Ohne Aktion wird er aktiv, sobald die App ganz beendet wurde. Neuer Katalogstand: Prüfung beim Start, beim Zurückkehren, bei `online` und von Hand; Anzeige per „Jetzt anzeigen“.

### Tests für Offline

- **Testserver** `e2e/support/app-server.ts`: liefert `dist/` mit den Headern aus `_headers` und kann das Netz „abschalten“, die Katalogantwort ersetzen (anderer Inhalt, Fehlerstatus, hängen, Abbruch mitten im Inhalt), eine andere `sw.js`-Version ausliefern und Anfragen zählen.
- **Offline-Specs** `e2e/offline-us-00*.spec.ts` setzen `test.use({ serviceWorkers: 'allow' })`; alle anderen Specs laufen mit `serviceWorkers: 'block'` (`playwright.config.ts`). Sie brauchen einen Build (`npm run build`).
- **Guard G15** (Stufe 15): In `e2e/offline-*.spec.ts` sind `setOffline(`, `.route(` und `routeFromHAR(` verboten, weil Playwright-WebKit damit auch Anfragen blockiert, die der Service Worker beantworten würde; das Netz wird nur über den Testserver gesteuert.
- Auf dem iPhone sind Offline und Aktualisierung nicht durch Automatik ersetzbar: Pflicht-Handtest [Abschnitte 9 bis 17](docs/manual/handtest-iphone.md).
- **`fake-indexeddb`:** Entwicklungsabhängigkeit, nur für Unit-Tests des Speicher-Ports; sie wird nicht ausgeliefert.

## Prüfliste für französische Texte

`node scripts/i18n-review.mjs list` erzeugt unter `docs/review/` die Datei `fr-pruefliste-<stand>.md` mit allen französischen Texten und ihrem deutschen Quelltext (ein Mensch füllt „Ergebnis“ und „Anmerkung“ aus); `list --since-approval` liefert nur Neues seit der letzten Freigabe, `stand` gibt den aktuellen Stand aus. Die Datei ist generiert und wird nie von Hand geändert; bestehende Listen werden nicht überschrieben. Ablauf und Freigabe-Vermerk: [docs/review/README.md](docs/review/README.md).

## Konfiguration

Eine optionale Umgebungsvariable (Beispiel: `.env.example`):

| Variable           | Bedeutung                                                                                                                                                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_CATALOG_URL` | Adresse der Katalogdatei. Leer (Standard) = `./data/catalog.json`. Ein Katalog auf fremdem Ursprung wird von der CSP blockiert; dann `connect-src` in `vite.config.ts` und `public/_headers` anpassen (ADR-0002, ADR-0008). |

Es gibt keine Secrets. Auf Cloudflare Pages wird zusätzlich `NODE_VERSION=22` gesetzt (siehe Hosting).

## Projektstruktur

```text
src/app/         Shell, Router (Hash-Routing), Katalogzustand
src/features/    Ansichten: overview, search, detail, language, status
src/domain/      Fachlogik ohne Framework: Sortierung, Suche, Filter, Gehaltsdarstellung
src/catalog/     Katalog laden und zur Laufzeit prüfen (CatalogRepository)
src/i18n/        Übersetzungsmodul, Textkataloge in locales/<sprache>/
src/platform/    Ports für Gerätefunktionen (Katalogspeicher, Service-Worker-Registrierung)
src/sw/          Service Worker (wird zu dist/sw.js gebündelt)
src/styles/      Design-Variablen, Dunkelmodus
public/          statische Dateien: data/catalog.json, Icons, Manifest, _headers
schemas/         JSON-Schema des Katalogs (v1)
e2e/             Playwright-Tests
scripts/         Prüfkette (check.d/), trace.sh, worktree-setup.sh
docs/            Stories, Architektur, Pläne, Daten, Bedienungsanleitung
```

## Katalog und Liefervertrag

Der Demokatalog (41 Werkstoffe) liegt in `public/data/catalog.json` und folgt dem Schema `schemas/catalog/v1/catalog.schema.json`. Er ist sprachneutral; Gruppen- und Elementnamen stehen in `src/i18n/locales/<sprache>/catalog.json`.

- Liefervertrag für Datenlieferanten: [docs/data/katalog-liefervertrag.md](docs/data/katalog-liefervertrag.md)
- Quellen und Grenzen (Demodaten ohne Gewähr): [docs/data/katalog-quellen.md](docs/data/katalog-quellen.md)
- Regeln: Der Liefervertrag unterscheidet **Integritätsregeln** (Verweise, Eindeutigkeit; prüft Stufe 26 und zur Laufzeit die App beim Laden, ein Verstoß verhindert die Anzeige) und **Lieferregeln** (nur Stufe 26, die App akzeptiert solche Kataloge). Jede Regel hat eine Kennung in der Fehlermeldung. Einzelheiten und Liste: [docs/data/katalog-liefervertrag.md](docs/data/katalog-liefervertrag.md).
- Prüfen: `scripts/check.sh 26` (Schema und Datenregeln), `scripts/check.sh 25` (Übersetzungen der Elemente).

## Mehrsprachigkeit

Deutsch ist die Quelle, Französisch und Englisch sind Beta. Neue Sprache ohne Codeänderung (ADR-0003):

1. Ordner `src/i18n/locales/<code>/` anlegen und die Dateien aus `de/` übersetzen (`common`, `overview`, `search`, `detail`, `status`, `language`, `catalog`).
2. `meta.json` ergänzen: `{ "code": "<code>", "nativeName": "...", "status": "beta", "source": false }`.
3. Lock-Dateien erzeugen: `node scripts/check.d/lib/i18n-check.mjs --update-lock <code>`.
4. `scripts/check.sh 25` muss grün sein. Sie prüft auch, dass die Laufzeit Zahlen- und Datumsformate der Sprache kennt (US-004/AK-11). Grenze: Die Prüfung nutzt die ICU-Daten von Node; ob Safari auf iOS die Sprache kennt, ist beim Hinzufügen zusätzlich am Gerät zu prüfen.
   Änderungen an Texten erfolgen zuerst auf Deutsch.

## Hosting

Cloudflare Pages, öffentlich unter `*.pages.dev` ([ADR-0008](docs/architecture/adr/0008-hosting-cloudflare-pages.md)). Einrichtung: [docs/manual/hosting-cloudflare.md](docs/manual/hosting-cloudflare.md). Security-Header stehen in `public/_headers`.

## Architektur und Anforderungen

- [Architektur (arc42)](docs/architecture/arc42.md), [ADRs](docs/architecture/adr/)
- Stories `docs/stories/`, Features `docs/features/`, [NFR](docs/nfr.md), [Qualitätsziele](docs/quality-goals.md)
- Statusübersicht: [docs/plan/STATUS.md](docs/plan/STATUS.md)
- Handtest auf dem iPhone: [docs/manual/handtest-iphone.md](docs/manual/handtest-iphone.md)

## Arbeitsweise

Das Projekt wird von einem Agenten-Team umgesetzt; Regeln in [CLAUDE.md](CLAUDE.md), Rolle des Product Owners im [Playbook](docs/playbook-product-owner.md). Agenten und Skills liegen in `.claude/`. `scripts/worktree-setup.sh` richtet Agenten-Worktrees ein.
