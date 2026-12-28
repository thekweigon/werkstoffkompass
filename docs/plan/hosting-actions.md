# Plan: Auslieferung zu Cloudflare Pages per GitHub Actions (Vorschlag)

- **Status:** Freigabe 1 PO am 2026-12-10 (ADR-0010 angenommen). Entscheidungen: Rückfall B2, falls B1 scheitert; Vorschauen nur bei grüner Prüfkette; Auslöser `push` auf allen Branches statt `pull_request`. **Abweichend vom Plan:** Umsetzung auf dem Arbeitsbranch `claude/modest-allen-r07zk8` zusammen mit Release 2, kein eigener Branch `story/US-018-…` (Empfehlung Supervisor, vom PO angenommen). Produktion wird damit mit dem Release-2-PR umgestellt.
- **ADRs:** ADR-0010 (neu, vorgeschlagen), ADR-0008 (Abschnitt „Entscheidung“ wird abgelöst), ADR-0006 (Stufen 28, 29, 60), ADR-0009 (`_headers`, `sw.js`)
- **Story:** neu **US-018** „Auslieferung ohne GitHub-App“ (Feature F-05), angelegt in T0. Begründung: Tests und Commits brauchen eine Story-ID mit Akzeptanzkriterien (CLAUDE.md, Rückverfolgbarkeit); US-017 ist abgenommen und deckt Auslieferung nicht ab.
- **Größe:** S–M, etwa 2,75 Agent-Tage plus 30–45 Minuten für den PO. Keine Teilung nötig.
- **Branch und PR:** Umsetzung auf dem Arbeitsbranch `claude/modest-allen-r07zk8` zusammen mit Release 2 (Entscheidung PO bei Freigabe 1, 2026-12-10). Der Nachweis B1 erfolgt über eine Vorschau des Arbeitsbranches; die Produktion wird mit dem Release-2-PR nach `main` umgestellt. (Ursprünglicher Vorschlag: eigener Branch `story/US-018-…` von `main` – verworfen.)

## Betroffene Bausteine
CI-Workflow (`.github/workflows/ci.yml`), neues Auslieferungswerkzeug `scripts/deploy/`, Prüfkette (Stufe 28 erweitert, Stufe 29 neu, Stufe 60 erweitert), Betriebsdoku (`docs/manual/hosting-cloudflare.md`, README, Changelog), Architektur (ADR-0008/0010, arc42 Abschnitt 7, Tech-Radar). Kein Produktivcode der App (`src/`, `public/`) ändert sich.

## Schnittstellen und Festlegungen

### Workflow `.github/workflows/ci.yml` (Gerüst, verbindlich in Struktur, nicht im Wortlaut)
```yaml
name: CI
on:
  push:
    branches: ['**']          # all branches, no tags
  workflow_dispatch:
    inputs:
      create_project:         # only for option B2/B3 (ADR-0010), default false
        type: boolean
        default: false
permissions:
  contents: read
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}
env:
  REQUIRE_CATALOG: '1'
  E2E_REQUIRE_WEBKIT: '1'
jobs:
  quality-gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<sha> # vX.Y.Z   (persist-credentials: false)
      - uses: actions/setup-node@<sha> # vX.Y.Z (node-version-file: .nvmrc)
      - npm ci · playwright install chromium webkit · scripts/check.sh · scripts/trace.sh   (as today)
      - uses: actions/upload-artifact@<sha> # vX.Y.Z  (name: dist, path: dist, retention-days: 14, if-no-files-found: error)
  deploy:
    needs: quality-gate
    if: github.repository == 'thekweigon/werkstoffkompass' && (github.event_name == 'push' || github.event_name == 'workflow_dispatch')
    runs-on: ubuntu-latest
    steps:
      - checkout (persist-credentials: false) · setup-node (.nvmrc)
      - run: npm ci --prefix scripts/deploy
      - uses: actions/download-artifact@<sha> # vX.Y.Z  (name: dist, path: dist)
      - name: Deploy
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          DEPLOY_BRANCH: ${{ github.ref_name }}
          CREATE_PROJECT: ${{ inputs.create_project }}
        run: scripts/deploy/deploy.sh      # no ${{ }} inside run blocks
      - run: scripts/deploy/smoke.sh       # reads URL from the previous step output (env), never from ${{ }} in the script text
```

### `scripts/deploy/` (neu)
| Datei | Inhalt |
|---|---|
| `package.json` | `"private": true`, keine `scripts`, `"dependencies": { "wrangler": "<exakte Version>" }` (Stand 2026-12-10: `4.173.1`), `"engines": { "node": ">=22" }` |
| `package-lock.json` | **neu erzeugen** mit `npm install --prefix scripts/deploy` – nie von Hand zusammenführen |
| `deploy.sh` | Eingaben nur über Umgebung: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DEPLOY_BRANCH`, `CREATE_PROJECT`, optional `PAGES_PROJECT` (Standard `werkstoffkompass`) und `PAGES_EXPECTED_SUBDOMAIN` (Standard `<projekt>.pages.dev`). Ablauf: (1) fehlen Secrets → Abbruch mit klarer Meldung; (2) `CREATE_PROJECT=true` → `wrangler pages project create "$PAGES_PROJECT" --production-branch main`, nur wenn das Projekt nicht existiert; (3) Subdomain des Projekts per `wrangler pages project list` lesen; bei `DEPLOY_BRANCH=main` Abbruch, wenn ≠ `PAGES_EXPECTED_SUBDOMAIN`; bei Vorschau nur Warnung; (4) `wrangler pages deploy dist --project-name "$PAGES_PROJECT" --branch "$DEPLOY_BRANCH" --commit-hash "$GITHUB_SHA" --commit-dirty=true`; (5) Adressen aus der Ausgabe lesen, in `$GITHUB_OUTPUT` (`url`, `alias_url`) und `$GITHUB_STEP_SUMMARY` schreiben. `WRANGLER_SEND_METRICS=false`. Wrangler aus `scripts/deploy/node_modules/.bin`, nie `npx` ohne Lockfile. |
| `deploy-lib.mjs` | reine Funktionen, von `deploy.sh` per `node` aufgerufen: `parseDeployOutput(text): { url: string, aliasUrl: string \| null }` (erste `https://…pages.dev`-Adresse bzw. Alias-Zeile; wirft bei keiner Adresse), `parseProjectSubdomain(listOutput, project): string \| null`, `isProduction(branch): boolean` (`branch === 'main'`) |
| `deploy-lib.test.mjs` | Selbsttest mit aufgezeichneten Beispielausgaben (Testnamen `US-018/AK-n`) |
| `smoke.sh` | `smoke.sh <url>`: per `curl -fsSI` mit Wiederholung (Edge-Verteilung, höchstens 6 × 10 s): `/` 200, `Content-Security-Policy` beginnt mit der Meta-CSP aus `vite.config.ts` (gleiche Extraktion wie Stufe 40) und enthält `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`; falls `dist/sw.js` existiert: `/sw.js` 200 mit `Cache-Control` enthält `no-cache`; `/data/catalog.json` 200. Exit ≠ 0 bei Abweichung. |
| `verify-action-pins.mjs` | (T2) online: für jede `uses: owner/repo@<sha> # vX.Y.Z` per `git ls-remote https://github.com/owner/repo 'refs/tags/vX.Y.Z' 'refs/tags/vX.Y.Z^{}'` prüfen, dass `<sha>` der Commit des Tags ist (bei annotierten Tags die `^{}`-Zeile). Nicht Teil von `check.sh` (Netz); Aufruf bei jeder Aktualisierung und vor jedem Release. |

### Prüfkette
- **Stufe 28 (erweitert, T2)** – `scripts/check.d/lib/workflow-check.mjs`, zusätzliche Regeln mit Datei und Zeile:
  - W1 (bestehend): `uses:` auf 40-Hex-SHA gepinnt.
  - W2: externe Action ohne Versionskommentar `# vX.Y.Z` → Fehler.
  - W3: `pull_request_target` oder `workflow_run` als Auslöser → Fehler.
  - W4: kein `permissions:` auf Workflow-Ebene oder irgendwo `: write` → Fehler.
  - W5: `secrets.` in einem Job ohne `needs: quality-gate` → Fehler.
  - W6: `${{` innerhalb eines `run:`-Blocks (einzeilig oder Blockskalar `|`/`>` bis zur nächsten Zeile mit gleicher oder kleinerer Einrückung) → Fehler; Werte über `env:` übergeben.
  - Zeilenbasiert, ohne YAML-Abhängigkeit, wie bisher. Selbsttest `workflow-check.test.mjs` mit je einem positiven und negativen Beispiel je Regel.
- **Stufe 29 `29-deploy.sh` (neu, T1)** – offline: `node --test scripts/deploy/deploy-lib.test.mjs`; `package.json` in `scripts/deploy/` hat `wrangler` mit exakter Version (kein `^`/`~`) und ein `package-lock.json` liegt vor; `deploy.sh` und `smoke.sh` sind ausführbar.
- **Stufe 60 (erweitert, T1)** – zusätzlich `npm audit --prefix scripts/deploy --audit-level=high`, sobald `scripts/deploy/package-lock.json` existiert.
- Gesamtlaufzeit ändert sich um wenige Sekunden.

### Neue Abhängigkeiten
| Abhängigkeit | Wo | Begründung |
|---|---|---|
| `wrangler` (exakt, eigenes Lockfile) | nur `scripts/deploy/`, nur Job `deploy` | Direct Upload zu Pages ist ohne Hersteller-CLI oder eigenen API-Client nicht möglich; Lockfile mit Integritäts-Hashes, `npm audit` in Stufe 60; keine Laufzeit- oder Build-Abhängigkeit der App (ADR-0010, Option C4) |
| `actions/upload-artifact`, `actions/download-artifact` (per SHA) | Workflow | geprüftes `dist/` unverändert in den Auslieferungs-Job tragen, ohne dass dort die Entwicklungs-Lieferkette läuft; Herausgeber wie `checkout`/`setup-node` |

Keine Cloudflare-Action (`cloudflare/wrangler-action`), siehe ADR-0010 Option C1.

## Vorschlag Akzeptanzkriterien US-018 (für T0, Formulierung durch `requirements-analyst`)
- **AK-1:** Gegeben ein Push auf `main` mit grüner Prüfkette, wenn der Workflow läuft, dann liegt das getestete `dist/` als Produktions-Deployment unter `https://<projekt>.pages.dev` mit dem Commit-Hash des Pushs, und der Rauchtest ist grün.
- **AK-2:** Gegeben ein Push auf einen anderen Branch mit grüner Prüfkette, dann entsteht eine Vorschau, ihre Adresse steht in der Job-Zusammenfassung, und Produktion bleibt unverändert.
- **AK-3:** Gegeben eine rote Prüfkette, dann wird nichts ausgeliefert.
- **AK-4:** Gegeben ein Lauf in einem anderen Repository (Fork) oder ein anderes Ereignis als Push/manueller Start, dann läuft der Auslieferungs-Job nicht.
- **AK-5:** Gegeben eine Workflow-Datei mit Schreibrecht, `pull_request_target`, Secret außerhalb eines Jobs mit `needs: quality-gate`, `${{ … }}` im `run:`-Block oder externer Action ohne Versionskommentar, dann scheitert Stufe 28 mit Datei und Zeile.
- **AK-6:** Gegeben eine ausgelieferte Adresse, dann prüft der Rauchtest CSP-Header (gleichlaufend mit der Meta-CSP), `X-Frame-Options`, `nosniff`, `sw.js` mit `no-cache` (falls vorhanden) und den Katalog; eine Abweichung macht den Lauf rot.
- **AK-7:** Gegeben ein Projekt, dessen Subdomain nicht `<projekt>.pages.dev` ist, wenn auf `main` ausgeliefert werden soll, dann bricht die Auslieferung vor dem Upload mit Hinweis ab.

## Aufgaben

### T0 – Story US-018 · `requirements-analyst` · zuerst
- **Dateien:** `docs/stories/US-018-auslieferung-actions.md` (neu), `docs/features/F-05-robustheit-und-pflege.md` (Story ergänzen).
- AK nach Vorschlag oben; Status `geplant`. Aufwand 0,25 Tage.

### T1 – Workflow und Auslieferungswerkzeug · `fullstack-dev` · nach T0, parallel zu T2
- **Dateien:** `.github/workflows/ci.yml`, `scripts/deploy/package.json` (neu), `scripts/deploy/package-lock.json` (neu erzeugen), `scripts/deploy/deploy.sh` (neu), `scripts/deploy/deploy-lib.mjs` (neu), `scripts/deploy/deploy-lib.test.mjs` (neu), `scripts/deploy/smoke.sh` (neu), `scripts/check.d/29-deploy.sh` (neu), `scripts/check.d/60-audit.sh`.
- SHAs für `upload-artifact`/`download-artifact` per `git ls-remote` ermitteln (Vorgehen ADR-0010, Abschnitt 5), Versionskommentar setzen; `checkout`/`setup-node` behalten und `persist-credentials: false` ergänzen.
- Die Regeln W2–W6 (T2) beim Schreiben einhalten, auch bevor T2 integriert ist.
- Kein Secret, keine Account-ID, kein Schlüssel in Dateien oder Beispielen; Platzhalter nur in der Doku.
- **Grün:** `scripts/check.sh 10 28 29 60` und vollständiger Lauf. Echte Auslieferung ist erst in T4 möglich (Secrets).
- Aufwand 1 Tag.

### T2 – Workflow-Guards und Pin-Prüfung · `tester` · nach T0, parallel zu T1
- **Dateien:** `scripts/check.d/lib/workflow-check.mjs`, `scripts/check.d/lib/workflow-check.test.mjs`, `scripts/check.d/28-workflows.sh` (nur Kommentar/Meldung), `scripts/deploy/verify-action-pins.mjs` (neu).
- Regeln W2–W6 wie oben, Testnamen `US-018/AK-5`; bestehende Tests `US-017/AK-1`, `AK-5` bleiben grün.
- Läuft heute gegen die alte `ci.yml`: W4/W5/W6 sind dort erfüllt; W2 ist erfüllt (beide Actions haben Versionskommentar). Prüfen, dass die alte und die neue `ci.yml` (nach T1) bestehen.
- **Grün:** `scripts/check.sh 28`; `node scripts/deploy/verify-action-pins.mjs` gegen die aktuelle `ci.yml` (mit Netz).
- Aufwand 0,5 Tage.

### T3 – Integration, Inbetriebnahme und Nachweis · Supervisor mit PO · nach T1, T2 und PO-Schritten 1–3
1. T1 und T2 auf `story/US-018-auslieferung-actions` übernehmen, `scripts/check.sh` grün, pushen.
2. **Nachweis „Actions laufen“:** Im Tab Actions erscheint innerhalb weniger Minuten ein Lauf für den Push. Kein Lauf → Rückfallweg R1.
3. **Nachweis B1:** Der Job `deploy` liefert die Vorschau in das bestehende Projekt. Erfolg und Rauchtest grün → weiter mit 5. Fehler beim Upload → Fehlermeldung an den PO, Entscheidung B2 oder B3 (PO-Schritt 4).
4. Nach B2/B3: Workflow manuell mit `create_project = true` auf dem Story-Branch starten (bzw. Projekt im Dashboard anlegen), Subdomain prüfen, Vorschau erneut ausliefern.
5. Release-2-PR nach `main` (enthält US-018); Vorschau-Adresse und Rauchtest-Ergebnis im PR nennen. PO merged (Freigabe 2) → Produktion wird ausgeliefert; Supervisor prüft `https://<projekt>.pages.dev` (Rauchtest grün im Lauf, App lädt auf dem iPhone).
6. `main` in `claude/modest-allen-r07zk8` übernehmen; ab dann entstehen Release-2-Vorschauen per Actions.
7. `docs/plan/STATUS.md` (einziger Schreiber: Supervisor) und Story-Status pflegen.
- Aufwand 0,25 Tage (ohne Wartezeit).

### T4 – Betriebsdoku · `tech-writer` · nach T3/Schritt 3 (Projektweg bekannt)
- **Dateien:** `docs/manual/hosting-cloudflare.md` (neu fassen: Auslieferung per Actions, Schlüssel, Rotation mit Ablaufdatum, Vorschau-Adresse aus der Job-Zusammenfassung, Rollback, Notweg), `README.md` (Abschnitt Prüfkette: Stufen 28-Regeln, 29, 60; „Actions und Wrangler aktualisieren“ mit `verify-action-pins.mjs`), `CHANGELOG.md` (Eintrag Betrieb, einziger Schreiber in diesem Schritt), `docs/manual/handtest-iphone.md` (nur die Stelle „Adresse der Test-Installation finden“).
- Aufwand 0,5 Tage.

### T5 – Architektur nachführen · `architect` · nach Freigabe 1 und T3
- **Dateien:** `docs/architecture/adr/0010-auslieferung-per-github-actions.md` (Status, Ergebnisse der „zu prüfen“-Punkte), `docs/architecture/adr/0008-hosting-cloudflare-pages.md` (Hinweis „Entscheidung zur Auslieferung abgelöst durch ADR-0010“), `docs/architecture/arc42.md` (Abschnitt 7: Vorschlag zur gültigen Verteilungssicht machen, Abschnitte 9 und 11), `docs/architecture/tech-radar.md` (Zeile „Auslieferung“ aus ADR-0010, Abschnitt 4).
- Aufwand 0,25 Tage.

## Reihenfolge und Parallelität
```mermaid
flowchart LR
  F1["Freigabe 1 PO<br/>(ADR-0010, Projektweg, offene Entscheidungen)"] --> T0["T0 Story US-018"]
  F1 --> PO["PO-Schritte 1–3<br/>Schlüssel, Account-ID, Secrets"]
  T0 --> T1["T1 Workflow + scripts/deploy"]
  T0 --> T2["T2 Stufe 28 + Pin-Prüfung"]
  T1 --> T3["T3 Integration, Nachweis Actions + B1,<br/>PR nach main, Freigabe 2"]
  T2 --> T3
  PO --> T3
  T3 --> T4["T4 Betriebsdoku"]
  T3 --> T5["T5 Architektur nachführen"]
```
- T1 ∥ T2: keine gemeinsame Datei (`scripts/deploy/verify-action-pins.mjs` gehört nur T2, alle übrigen Dateien unter `scripts/deploy/` nur T1).
- T4 ∥ T5: keine gemeinsame Datei.
- Gemeinsame Dateien: `CHANGELOG.md` nur T4; `docs/plan/STATUS.md` nur Supervisor; `package-lock.json` des Hauptprojekts bleibt unverändert.

## Schritte für den PO (Klickanleitung)
Menünamen bei Cloudflare und GitHub ändern sich gelegentlich; suche bei Abweichung den sinngemäß gleichen Punkt. Den Schlüssel nirgends sonst speichern, nicht in Chat, Mail oder Datei.

**1. API-Schlüssel bei Cloudflare erzeugen**
1. https://dash.cloudflare.com öffnen und anmelden.
2. Oben rechts auf das Personensymbol › „My Profile“ (Mein Profil).
3. Links „API Tokens“ › „Create Token“.
4. Unten bei „Custom token“ auf „Get started“.
5. Name: `github-actions-pages-deploy`.
6. Permissions: erste Auswahl „Account“, zweite „Cloudflare Pages“, dritte „Edit“. Keine weitere Zeile.
7. Account Resources: „Include“ › dein Konto (nicht „All accounts“).
8. Client IP Address Filtering: leer lassen.
9. TTL: Startdatum heute, Enddatum in 6 Monaten (z. B. 2027-06-10). Datum im Kalender als Erinnerung „Cloudflare-Schlüssel erneuern“ eintragen.
10. „Continue to summary“ › prüfen, dass nur „Cloudflare Pages: Edit“ für dein Konto steht › „Create Token“.
11. Den angezeigten Schlüssel kopieren (er wird nur einmal angezeigt) und direkt in Schritt 3.3 einfügen.

**2. Account-ID ablesen**
1. Im Cloudflare-Dashboard links „Workers & Pages“ (bzw. „Compute“ › „Workers & Pages“).
2. Rechts in der Spalte steht „Account ID“ mit Kopiersymbol › kopieren. Alternativ steht sie in der Adresszeile: `dash.cloudflare.com/<Account-ID>/…` (32 Zeichen, 0–9 und a–f).

**3. Secrets bei GitHub anlegen**
1. https://github.com/thekweigon/werkstoffkompass öffnen.
2. „Settings“ (Reiter oben) › links „Secrets and variables“ › „Actions“.
3. Reiter „Secrets“ › „New repository secret“ › Name `CLOUDFLARE_API_TOKEN`, Wert = Schlüssel aus Schritt 1 › „Add secret“.
4. Noch einmal „New repository secret“ › Name `CLOUDFLARE_ACCOUNT_ID`, Wert = Account-ID aus Schritt 2 › „Add secret“.
5. Prüfen: Beide Namen stehen in der Liste (Werte sind nicht mehr sichtbar, das ist richtig).
6. Zusätzlich bitte nachsehen: „Settings“ › „Actions“ › „General“ › „Actions permissions“ steht auf „Allow all actions and reusable workflows“ oder erlaubt mindestens Actions von GitHub (`actions/*`). Wenn GitHub hier oder beim Anlegen der Secrets einen Hinweis auf eine Einschränkung zeigt: Bildschirmfoto an den Supervisor.
7. Dem Supervisor melden: „Secrets angelegt“. Den Schlüssel selbst nie weitergeben.

**4. Nur falls der Supervisor meldet, dass das bestehende Projekt den Upload ablehnt (Entscheidung B2 oder B3)**
- **B3 (neue Adresse, kein Ausfall):** nichts löschen. Dem Supervisor den gewünschten Projektnamen nennen (z. B. `werkstoffkompass-app`); die App liegt danach unter `https://<name>.pages.dev`. Auf dem iPhone die App vom Home-Bildschirm löschen und von der neuen Adresse neu hinzufügen.
- **B2 (gleiche Adresse, kurzer Ausfall, Risiko Namenszusatz):** in einem Zug mit dem Supervisor, nicht über Nacht:
  1. Cloudflare › „Workers & Pages“ › Projekt `werkstoffkompass` › „Settings“ › ganz unten „Delete project“ › Projektnamen eintippen › bestätigen. Ab jetzt ist die App offline.
  2. Dem Supervisor melden „gelöscht“. Er startet den Workflow mit `create_project` (oder du legst im Dashboard unter „Workers & Pages“ › „Create“ › „Pages“ › „Upload assets“/„Direct Upload“ ein Projekt namens `werkstoffkompass` an, ohne Dateien hochzuladen, sofern das Dashboard das erlaubt).
  3. Die angezeigte Adresse prüfen: genau `<projekt>.pages.dev`? Steht dort ein Zusatz (z. B. `<projekt>-1ab.pages.dev`), nichts weiter tun und dem Supervisor melden; dann entscheidest du zwischen „Zusatz akzeptieren“ (wie B3) und „warten und später erneut versuchen“.
- Der Supervisor führt den manuellen Workflow-Start durch; falls GitHub das nur dir erlaubt: Repository › „Actions“ › links „CI“ › „Run workflow“ › Branch `story/US-018-auslieferung-actions` › Haken bei `create_project` › „Run workflow“.

**5. Freigabe 2:** Den PR „US-018: Auslieferung per GitHub Actions“ nach Prüfung mergen. Etwa 10 Minuten später ist Produktion neu ausgeliefert; der Supervisor bestätigt den Rauchtest.

**Schlüssel erneuern (alle 6 Monate oder bei Verdacht):** Schritt 1 wiederholen › in GitHub beim Secret `CLOUDFLARE_API_TOKEN` „Update“ und neuen Wert eintragen › Supervisor startet einen Lauf › bei Cloudflare unter „API Tokens“ den alten Schlüssel löschen.

## Rückfallweg
| Fall | Vorgehen |
|---|---|
| R1: Actions starten nicht oder Secrets lassen sich nicht anlegen | Auslieferung von Hand durch den PO an seinem Rechner: Repository-Stand holen, `npm ci`, `scripts/check.sh` grün, `npx wrangler@<Version aus scripts/deploy/package.json> login` (Browser-Anmeldung, kein Schlüssel), `npx wrangler@<Version> pages deploy dist --project-name werkstoffkompass --branch <branch>`. Der Supervisor stellt eine Schritt-für-Schritt-Anleitung bereit. Parallel die Klärung mit GitHub weiterführen. Bei dauerhaftem Ausfall: Repository-Hosting neu bewerten (eigenes ADR). |
| R2: Upload in bestehendes Projekt abgelehnt | PO-Schritt 4 (B2 oder B3). |
| R3: Namenszusatz nach B2 | Zusatz akzeptieren (Doku, Homescreen neu) oder abwarten; Produktion bis dahin auf der Zusatz-Adresse. |
| R4: Rauchtest rot nach Auslieferung (z. B. `_headers` nicht übernommen) | Vorschau: kein Schaden, Ursache beheben. Produktion: im Dashboard „Rollback“ auf das vorherige Deployment (B1), sonst Revert-PR; Befund in ADR-0010 eintragen. Bleibt `_headers` bei Direct Upload wirkungslos, ist das ein Architekturbefund (neues ADR, z. B. Header per Pages-Funktion). |
| R5: Neue Auslieferung fehlerhaft | Dashboard „Rollback“ oder Re-run eines älteren grünen Laufs (Artefakt 14 Tage), dauerhaft per Revert-PR. |
| R6: GitHub-App wieder erlaubt | Kein Zurück nötig; A1 bleibt (getesteter Build). Optional später Git-Integration in einem neuen Projekt (eigene Entscheidung). |

## Risiken
- Unbelegte Herstelleraussagen (ADR-0010, „zu prüfen“) – jede wird in T3 durch einen ungefährlichen Vorschau-Lauf geklärt, bevor etwas gelöscht wird.
- Jeder Push startet jetzt die Prüfkette (~9 Minuten). Viele Kleinst-Commits (z. B. Handtest-Protokoll) verbrauchen Actions-Minuten; `cancel-in-progress` dämpft das. Bei Engpass entscheidet der PO über `paths-ignore` für `docs/**` auf Nicht-`main`-Branches.
- Handtest-Stände mit absichtlich ungültigem Katalog werden nicht mehr als Vorschau ausgeliefert (Prüfkette rot). Offene Entscheidung PO, siehe unten.
- Secret im Repository-Speicher: minimaler Umfang, befristet, nur im Auslieferungsschritt, Guards W3–W6.

## Offene Entscheidungen des PO (Teil von Freigabe 1)
1. ADR-0010 annehmen (A1 + C4).
2. Projektweg, falls B1 scheitert: B2 (gleiche Adresse, Ausfall, Risiko Zusatz) oder B3 (neue Adresse). Empfehlung B2, aber vorher B1 testen.
3. Vorschauen nur bei grüner Prüfkette, auch für Handtest-Stände (Empfehlung: ja; für ungültige Testkataloge stellt der Supervisor Stände bereit, die die Prüfkette bestehen, oder fragt im Einzelfall).
4. Auslöser `pull_request` entfällt zugunsten von `push` auf allen Branches (Empfehlung: ja).
5. Seit wann starten keine Actions-Läufe mehr (vor oder nach dem 2026-12-10, 10:12 UTC)? Hilft bei der Einschätzung, ob Actions weiter laufen.
