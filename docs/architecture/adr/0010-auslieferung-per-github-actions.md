# ADR-0010: Auslieferung zu Cloudflare Pages per GitHub Actions und Wrangler (Direct Upload)

- **Status:** angenommen (Freigabe 1 PO, 2026-12-10; Rückfall B2; Umsetzung als US-018 auf dem Arbeitsbranch zusammen mit Release 2)
- **Hinweis:** ergänzt durch [ADR-0011](0011-ueberbrueckung-auslieferung-aus-cloud-umgebung.md) (angenommen, Freigabe 1 PO 2026-12-10): Überbrückung per Auslieferung aus der Cloud-Arbeitsumgebung, solange GitHub Actions nicht laufen. Diese Entscheidung bleibt der Zielweg.
- **Hinweis:** ergänzt durch [ADR-0013](0013-auslieferung-build-kennung-und-abgleich-main.md) (angenommen, Freigabe 1 PO 2026-12-28, US-023): Build-Kennung `dist/build-id.json` und Prüfungen in `deploy.sh` vor jedem Aufruf von Wrangler. ADR-0013 ersetzt hier die Zeile „Weitere Wrangler-Angaben“ (Abschnitt 1) und den Satz zum Notweg ohne Actions (Abschnitt 7). Die übrigen Aussagen gelten weiter.
- **Datum:** 2026-12-10
- **Bezug:** ADR-0008 (ersetzt dort den Abschnitt „Entscheidung“, Satz „Cloudflare baut selbst aus dem Repository (Git-Integration); die GitHub-Actions-CI … deployt nicht. Kein Secret im Repository oder in CI nötig.“ und die Tabelle „Einstellungen im Cloudflare-Projekt“), ADR-0006 (Prüfkette), ADR-0009 (Service Worker, `_headers`), US-017 (Actions per SHA, Stufe 28), NFR-02, NFR-08, Qualitätsziel 3 (Sicherheit), Qualitätsziel 1 (Funktionale Eignung: ausgeliefert wird nur Geprüftes)

Kennzeichnung: **„zu prüfen“** markiert Aussagen über Cloudflare oder GitHub, die in dieser Sitzung nicht aus einer erreichbaren Quelle belegt werden konnten (Herstellerdoku nicht abrufbar). Sie werden in Aufgabe T0 des Plans `docs/plan/hosting-actions.md` geklärt, bevor etwas gelöscht wird.

## Kontext
- Cloudflare Pages (Projekt `werkstoffkompass`, Produktion `main` → https://<projekt>.pages.dev, Vorschau je Branch) ist bisher über die GitHub-App „Cloudflare Workers and Pages“ mit dem Repository verbunden (ADR-0008). Cloudflare baut selbst; GitHub Actions ist nur Qualitäts-Gate.
- Die Git-Anbindung von Cloudflare Pages ist ausgefallen: Die GitHub-App kann nicht mehr autorisiert werden. Cloudflare meldet „The project is linked to a repository that no longer exists“; seitdem gibt es keine neue Auslieferung. Produktion zeigt weiterhin den letzten Stand (Release 0.1.0).
- Der PO hat entschieden (2026-12-10): bei Cloudflare bleiben und per GitHub Actions mit Wrangler und API-Schlüssel als Repository-Secret ausliefern. Die Klärung mit GitHub läuft parallel.

### Befund GitHub Actions (geprüft 2026-12-10 per `gh api …/actions/runs`)
| Lauf | Ereignis | Branch | Start (UTC) | Dauer | Ergebnis |
|---|---|---|---|---|---|
| 48522557058 | push | main (Merge PR #4) | 2026-12-10 10:12 | 8:40 min | success |
| 48424993273 | pull_request | claude/modest-allen-r07zk8 | 2026-12-09 22:53 | 9:10 min | success |
| 48414635619 | push | main (Merge PR #3) | 2026-12-09 21:56 | 6:53 min | success |

- Insgesamt 7 Läufe, alle Workflow „CI“, ausgelöst durch den PO. Der jüngste Lauf (2026-12-10 10:12 UTC) lief vollständig und grün – Actions liefen also für dieses Repository, mindestens bis zu diesem Zeitpunkt. Seit wann Läufe nicht mehr starten, ist **zu prüfen** (Frage an den PO).
- Seit 10:12 UTC gab es keine Läufe, obwohl auf `claude/modest-allen-r07zk8` viele Commits gepusht wurden. Das erklärt sich aus den Auslösern in `.github/workflows/ci.yml`: `pull_request` (jeder PR) und `push` nur auf `main`. Seit dem Merge von PR #4 ist kein PR offen, also löst kein Push aus. Das ist **kein** Hinweis auf einen Ausfall von Actions, aber auch kein Beweis, dass neue Läufe heute starten. Der Nachweis ist der erste Push mit dem neuen Auslöser (Plan, T1).
- Die Abfrage der Actions-Einstellungen (`…/actions/permissions`) ist aus dieser Sitzung durch den Proxy gesperrt; ob Actions im Repository eingeschränkt sind, ist **zu prüfen** (PO: Settings › Actions › General).

## Optionen

### A. Weg der Auslieferung (Entscheidung PO: A1)
| Option | Vorteile | Nachteile |
|---|---|---|
| **A1: GitHub Actions baut, prüft und lädt `dist/` per Wrangler hoch (Cloudflare Pages Direct Upload)** | keine GitHub-App nötig; ausgeliefert wird genau der geprüfte Build (heute baut Cloudflare unabhängig von der Prüfkette neu); Adresse, `_headers`, Rollback und CDN bleiben; Hosting-Entscheidung ADR-0008 bleibt gültig | ein Secret (API-Schlüssel) im Repository-Secret-Speicher; eine neue Build-Abhängigkeit (Wrangler); Actions-Minuten |
| A2: Netlify per CLI aus Actions | gleiche Mechanik wie A1, `_headers` kompatibel | Hosterwechsel: neue Adresse, neues Konto, neuer Ursprung (Homescreen-App neu anlegen); gleiches Secret-Thema; kein Vorteil gegenüber A1 |
| A3: GitHub Pages | kein weiteres Konto und kein Fremd-Secret | bei privatem Repository kostenpflichtig; keine eigenen HTTP-Header (CSP ohne `frame-ancestors`, kein `no-cache` für `sw.js` – ADR-0009 AK-7 nicht erfüllbar); keine Vorschau je Branch |
| A4: Warten, bis die Git-Anbindung wieder funktioniert | kein Aufwand, kein Secret | Dauer unbekannt; Release 2 kann nicht auf der Vorschau getestet und nicht ausgeliefert werden; iPhone-Handtests blockiert |

### B. Cloudflare-Projekt
| Option | Vorteile | Nachteile |
|---|---|---|
| **B1: bestehendes Projekt `werkstoffkompass` per `wrangler pages deploy` bespielen** | Adresse, Deployment-Historie und Rollback bleiben; kein Ausfall | ob ein Git-verbundenes Projekt Direct Uploads annimmt, ist **zu prüfen** (Ergebnis offen; belegt ist nach Erinnerung nur die Gegenrichtung: ein Direct-Upload-Projekt lässt sich nicht nachträglich mit Git verbinden). Der Test ist billig und ohne Risiko (Vorschau-Auslieferung, siehe Entscheidung 1). Ein verwaistes Git-Projekt könnte bei jedem Push weiter erfolglos zu bauen versuchen (Rauschen, kein Schaden); automatische Builds wenn möglich abschalten (**zu prüfen**, ob die Einstellung bei getrennter Verbindung erreichbar ist) |
| B2: altes Projekt löschen, unter gleichem Namen als Direct-Upload-Projekt neu anlegen | sauberer Zustand ohne Git-Verbindung | kurzer Ausfall der Produktion zwischen Löschen und erster Auslieferung; Deployment-Historie und Rollback-Ziele gehen verloren; **Risiko Namenszusatz:** ist die Subdomain `<projekt>.pages.dev` nach dem Löschen nicht sofort frei, vergibt Cloudflare eine Adresse mit Zusatz (z. B. `<projekt>-xyz.pages.dev`) – Verhalten und Wartezeit **zu prüfen**; nicht umkehrbar |
| B3: zusätzliches Direct-Upload-Projekt mit neuem Namen (z. B. `werkstoffkompass-app`) | kein Ausfall, altes Projekt bleibt als Rückfall | neue Adresse = neuer Ursprung: Homescreen-App neu anlegen; Lesezeichen und Handtest-Doku ändern. Heute (0.1.0 ohne Offline-Speicher) ist das der billigste Zeitpunkt für einen Adresswechsel, nach Release 2 gingen gespeicherte Kataloge verloren |

### C. Werkzeug zum Hochladen (neue Abhängigkeit)
| Option | Vorteile | Nachteile |
|---|---|---|
| C1: `cloudflare/wrangler-action@<SHA>` (aktuell v4.1.3, Tag-Commit `953926a2e2182532811c01a25e53647d93bf07c0`, per `git ls-remote` ermittelt 2026-12-10) | vom Hersteller gepflegt; liefert die Deployment-Adresse als Ausgabe | zwei Ebenen: die Action installiert Wrangler zur Laufzeit per `npm` **ohne Lockfile** – transitive Pakete ungepinnt, kein `npm audit`; die Action sieht den API-Schlüssel; zweite Version (`wranglerVersion`) muss zusätzlich exakt gesetzt werden |
| C2: `npx --yes wrangler@<exakte Version>` | eine Ebene, Hauptpaket exakt | transitive Pakete zur Laufzeit aufgelöst (ungepinnt, nicht geprüft) |
| C3: Wrangler als exakte `devDependency` im Haupt-`package.json` | Lockfile mit Integritäts-Hashes; Stufe 60 prüft es | jede Installation (Agenten-Worktrees, CI-Gate, lokal) zieht Wrangler samt Laufzeit-Binärdateien (groß) – langsamer; Audit-Meldungen des Auslieferungswerkzeugs machen das Produkt-Gate rot |
| **C4: eigenes Mini-Paket `scripts/deploy/package.json` + `package-lock.json` mit Wrangler exakt, Installation nur im Auslieferungs-Job per `npm ci --prefix scripts/deploy`** | Lockfile mit Integritäts-Hashes für alle transitiven Pakete; keine Fremd-Action sieht den Schlüssel; Haupt-Installation unverändert; per `npm audit --prefix scripts/deploy` prüfbar | zweites Lockfile pflegen (Aktualisierung je Release wie die Actions-SHAs) |

## Entscheidung (vorgeschlagen)
**A1 + B1 (Rückfall B2, Alternative B3 nach Wahl des PO) + C4.**

### 1. Projekt und Adressen
- Ziel ist das bestehende Projekt `werkstoffkompass`. Der erste Versuch ist eine **Vorschau**-Auslieferung (Branch `claude/modest-allen-r07zk8`), nie die Produktion; so bleibt Produktion unberührt, falls B1 scheitert.
- Scheitert B1 (Fehlermeldung des Uploads, z. B. wegen der Git-Verbindung), entscheidet der PO zwischen B2 (gleiche Adresse, Risiko Namenszusatz, kurzer Ausfall) und B3 (neue Adresse, kein Ausfall). Empfehlung: B2, weil die Adresse beim PO und in der Doku eingeführt ist; vor dem Löschen in T0 klären, ob die Subdomain sofort frei wird. Anlegen des neuen Projekts über `wrangler pages project create werkstoffkompass --production-branch main` (manuell ausgelöster Workflow, siehe 3.) oder im Dashboard. Das Auslieferungsskript prüft vor jeder Produktionsauslieferung, dass das Projekt die erwartete Subdomain `<projekt>.pages.dev` hat (Variable `PAGES_EXPECTED_SUBDOMAIN`), und bricht sonst ab – ein Namenszusatz fällt damit auf, statt still eine andere Adresse zu bespielen.
- **Produktion** = Auslieferung mit `--branch main` (Produktionsbranch des Projekts). **Vorschau** = `wrangler pages deploy dist --project-name werkstoffkompass --branch <branch>`; Adressen `https://<hash>.<projekt>.pages.dev` (je Auslieferung) und als Alias `https://<branch-kurz>.<projekt>.pages.dev` – Branchname klein, andere Zeichen als `a-z0-9` werden `-`, Länge begrenzt (**zu prüfen**: genaue Regel; beobachtet: `claude/modest-allen-r07zk8` → `<branch>.<projekt>.pages.dev`, siehe `docs/plan/STATUS.md`). Das Skript liest die tatsächliche Adresse aus der Wrangler-Ausgabe und schreibt sie in die Job-Zusammenfassung, statt sie selbst zu berechnen.
- Weitere Wrangler-Angaben: `--commit-hash "$GITHUB_SHA"`, `--commit-dirty=true` (Build stammt nicht aus einem Git-Checkout im Sinne von Wrangler), Telemetrie aus (`WRANGLER_SEND_METRICS=false`).
  - **Ersetzt durch ADR-0013, Entscheidung 3 (2026-12-28):** `--commit-hash` ist immer der geprüfte `HEAD` (auch ohne `GITHUB_SHA`); `--commit-dirty` ist `false`, wenn Build-Kennung und Arbeitskopie unverändert sind, sonst `true`. Telemetrie bleibt aus.

### 2. `_headers`, SPA-Verhalten, Weiterleitungen
- Unverändert. `dist/` ist derselbe Ordner wie heute (`npm run build`, Stufe 40 prüft `dist/_headers`). Pages wertet `_headers` (und `_redirects`) im hochgeladenen Ordner auch bei Direct Upload aus; das ist Herstellerverhalten für beide Wege, hier aber **zu prüfen**. Nachweis automatisch: Nach jeder Auslieferung prüft ein Rauchtest (`scripts/deploy/smoke.sh <adresse>`) per `curl -I`: `/` liefert 200 mit `Content-Security-Policy` (beginnt mit der Meta-CSP, enthält `frame-ancestors 'none'`), `X-Frame-Options: DENY`; `/sw.js` (falls im Build) mit `Cache-Control: no-cache`; `/data/catalog.json` 200. Schlägt der Rauchtest fehl, ist der Job rot.
- Die Weiterleitung `/index.html` → `/` und die Auslieferung von `index.html` für unbekannte Pfade ohne `404.html` sind Eigenschaften der Pages-Auslieferung, nicht des Build-Wegs; sie bleiben (Hash-Routing braucht sie ohnehin nicht, ADR-0004).
- Die Cloudflare-Umgebungsvariable `NODE_VERSION` entfällt; Node kommt in Actions aus `.nvmrc`.

### 3. Workflow (`.github/workflows/ci.yml`, ein Workflow, zwei Jobs)
- **Auslöser:** `push` auf alle Branches (`branches: ['**']`, keine Tags) und `workflow_dispatch` (manuell, z. B. erneut ausliefern; optionale Eingabe `create_project` nur für B2/B3). Der Auslöser `pull_request` entfällt: Das Repository ist privat, alle Branches liegen im Repository selbst; der Push-Lauf meldet seinen Status am selben Commit und damit auch im PR. Kein `pull_request_target`, kein `workflow_run`.
- **Rechte:** auf Workflow-Ebene `permissions: contents: read`, keine weiteren. `actions/checkout` mit `persist-credentials: false`.
- **Job `quality-gate`** wie heute (`npm ci`, Browser, `scripts/check.sh`, `scripts/trace.sh`). Danach lädt er genau das geprüfte `dist/` als Artefakt hoch (`actions/upload-artifact`, Aufbewahrung 14 Tage). Stufe 40 baut, Stufe 50 baut nur neu, wenn Quellen neuer sind; nach dem Lauf ist `dist/` der getestete Build.
- **Job `deploy`:** `needs: quality-gate`, also nur nach grüner Prüfkette. Bedingung `if: github.repository == 'thekweigon/werkstoffkompass' && (github.event_name == 'push' || github.event_name == 'workflow_dispatch')` – in Forks und für fremde Ereignisse läuft er nicht (Forks bekommen die Secrets ohnehin nicht). Schritte: Checkout (nur für `scripts/deploy/`), Node aus `.nvmrc`, `npm ci --prefix scripts/deploy`, Artefakt `dist` herunterladen (`actions/download-artifact`), `scripts/deploy/deploy.sh`, `scripts/deploy/smoke.sh`. Kein `npm ci` des Hauptprojekts und keine Testbrowser in diesem Job: Der Schlüssel liegt nie in einem Job, in dem die gesamte Entwicklungs-Lieferkette lief.
- **Secrets** `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID` nur als `env:` des Auslieferungsschritts, nicht auf Job- oder Workflow-Ebene.
- **Keine Ausdrücke in Skripten:** Branchname, Commit-Nachricht und andere vom Ereignis gelieferte Werte gelangen nur über `env:` in `run:`-Blöcke, nie als `${{ … }}` im Skripttext (Schutz vor Befehlseinschleusung über Branchnamen).
- **Gleichzeitigkeit:** auf Workflow-Ebene `concurrency: ci-${{ github.ref }}`; auf Nicht-`main`-Branches bricht ein neuer Push den laufenden Lauf ab (`cancel-in-progress`), auf `main` läuft ein begonnener Lauf zu Ende und nur der jüngste wartende folgt – Produktion wird nie von einem älteren Stand überschrieben.
- **Folge für die Vorschau:** Eine Vorschau entsteht nur bei grüner Prüfkette. Absichtlich ungültige Katalogstände für Handtests (z. B. US-015) lassen Stufe 26 scheitern und werden nicht ausgeliefert; solche Stände stellt der Supervisor über eine Testkatalog-Datei bereit, die die Lieferregeln erfüllt, oder der PO entscheidet im Einzelfall (offene Entscheidung, siehe Plan).

### 4. Abhängigkeit Wrangler (C4)
- `scripts/deploy/package.json` (privat, ohne Skripte) mit `wrangler` in **exakter** Version (Stand 2026-12-10: `4.173.1`, `npm view wrangler version`; der Entwickler setzt die zum Umsetzungszeitpunkt aktuelle Version) und eingechecktem `package-lock.json`. Installation ausschließlich im Job `deploy`.
- **Begründung als neue Abhängigkeit:** Ohne Wrangler (oder die gleichwertige Cloudflare-API mit eigenem Upload-Code) ist Direct Upload nicht möglich; der Hersteller-CLI ist weniger Eigenbau-Risiko als ein eigener API-Client. Wrangler ist eine reine Auslieferungs-Abhängigkeit: kein Teil von `dist/`, keine Laufzeitabhängigkeit, kein Einfluss auf ADR-0001.
- **Prüfung:** Stufe 60 auditiert zusätzlich `scripts/deploy` (`npm audit --prefix scripts/deploy --audit-level=high`), sobald das Lockfile existiert.
- **Aktualisierung:** manuell je Release wie die Actions-SHAs (ADR-0006/0008, US-017), Prüfpunkt in der Release-Checkliste.
- **Tech-Radar (Vorschlag, nach Annahme eintragen):** Zeile „Auslieferung statischer Web-Apps | Cloudflare Pages per Direct Upload aus GitHub Actions; Wrangler in exakter Version mit eigenem Lockfile (`scripts/deploy/`); keine Hoster-Actions von Drittanbietern; ausgeliefert wird nur das von der Prüfkette getestete Artefakt“.

### 5. Actions per SHA (Stufe 28)
- Neu verwendet: `actions/upload-artifact` und `actions/download-artifact` (beide Organisation `actions`, wie `checkout`/`setup-node`). Keine Cloudflare-Action (C4).
- **SHA ermitteln:** `git ls-remote https://github.com/actions/upload-artifact 'refs/tags/v<X.Y.Z>' 'refs/tags/v<X.Y.Z>^{}'` – bei annotierten Tags gilt die `^{}`-Zeile (der Commit), sonst die einzige Zeile. Eintrag `uses: actions/upload-artifact@<40 Hex> # v<X.Y.Z>`.
- **SHA prüfen:** Stufe 28 prüft offline das Format (bestehend). Neu (Plan, T2): (a) Versionskommentar `# vX.Y.Z` ist bei externen Actions Pflicht; (b) ein Online-Prüfskript `scripts/deploy/verify-action-pins.mjs` (nicht Teil von `check.sh`, weil netzabhängig) vergleicht jede SHA mit dem Tag aus dem Kommentar per `git ls-remote` gegen das **Original-Repository** – das schließt SHAs aus Forks aus, die über das Original-Repository erreichbar wären. Aufruf bei jeder Aktualisierung und in der Release-Checkliste.
- Zusätzlich billige Workflow-Guards in Stufe 28 (Plan, T2): kein `pull_request_target`/`workflow_run`; Workflow-Ebene `permissions:` vorhanden und nirgends `write`; `secrets.` nur in Jobs mit `needs: quality-gate`; kein `${{ github.event.…`, `${{ github.head_ref` oder `${{ github.ref_name` innerhalb von `run:`-Blöcken.

### 6. API-Schlüssel
- **Art:** Cloudflare „API Token“ (nicht der globale API Key), benutzerdefiniert. **Berechtigung:** nur „Account › Cloudflare Pages › Edit“; **Kontoressourcen:** nur das eine Konto des PO; keine Zonen-Rechte. Dass „Pages Edit“ für `pages deploy`, `pages project list` und `pages project create` ausreicht, wenn `CLOUDFLARE_ACCOUNT_ID` gesetzt ist, ist **zu prüfen** (Erwartung: ja; falls Wrangler zusätzlich Benutzerdetails abfragt, ist „User › User Details › Read“ die kleinste Ergänzung).
- **Ablauf:** befristet, Enddatum 6 Monate nach Erstellung. IP-Filter nicht gesetzt (Adressen der GitHub-Runner wechseln).
- **Ablage:** GitHub › Repository › Settings › Secrets and variables › Actions › Repository secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. Die Account-ID ist kein Geheimnis, als Secret aber in Protokollen maskiert. GitHub-Environments mit Branch-Schutz für Produktion wären strenger, sind für private Repositories im kostenlosen Plan aber nicht verfügbar (**zu prüfen** je Kontoplan); deshalb Repository-Secrets.
- **Rotation:** spätestens zum Ablaufdatum und sofort bei Verdacht: (1) neuen Schlüssel gleicher Art erzeugen, (2) Secret in GitHub überschreiben, (3) Workflow manuell starten (Vorschau), (4) alten Schlüssel bei Cloudflare löschen. Erinnerung im Kalender des PO; das Ablaufdatum steht in `docs/manual/hosting-cloudflare.md` (ohne den Schlüssel).
- Ob sich Repository-Secrets anlegen lassen, ist **zu prüfen** (Schritt 3 der PO-Anleitung zeigt es unmittelbar).

### 7. Rollback
- Cloudflare › Projekt › Deployments › früheres Produktions-Deployment › „Rollback“ – gilt auch für Direct-Upload-Deployments (**zu prüfen**); bei B2 erst ab der ersten neuen Auslieferung.
- Alternativ: Revert-Commit auf `main` (über PR); der Workflow liefert nach grüner Prüfkette aus. „Re-run“ eines alten Laufs liefert dessen Stand erneut aus, solange das Artefakt aufbewahrt ist (14 Tage).
- Notweg ohne Actions (Actions nicht verfügbar): lokal `scripts/check.sh` grün, dann `npx wrangler@<Version aus scripts/deploy/package.json> pages deploy dist --project-name werkstoffkompass --branch main` nach `wrangler login` (Browser-Anmeldung, kein Schlüssel im Repository). Nur durch den PO oder auf seinem Rechner; im Plan beschrieben.
  - **Ersetzt durch ADR-0013, Entscheidung 4 (2026-12-28):** Notweg vom Mac nur über `scripts/deploy/deploy.sh` mit kontogebundenem Schlüssel und Account-ID aus der Umgebung, Schritt für Schritt nach `docs/manual/auslieferung-mac.md`. Ein direkter Aufruf von `wrangler pages deploy` nach `wrangler login` umgeht alle Prüfungen und wird nicht mehr dokumentiert.

## Konsequenzen
- Ausgeliefert wird genau der getestete Build (heute baute Cloudflare unabhängig neu). Produktion ändert sich etwa 10 Minuten nach dem Merge nach `main` (Dauer der Prüfkette), nicht mehr parallel zur Prüfkette.
- Erstmals liegt ein Secret beim Repository. Schutz: minimaler, befristeter Schlüssel; nur im Auslieferungsschritt; kein Fremd-Action-Code mit Zugriff; keine Läufe für Forks; keine Ausdrücke in Skripten. Ein abgeflossener Schlüssel erlaubt Auslieferungen in Pages-Projekte des Kontos (Verunstaltung der App), keine DNS- oder Kontoänderungen.
- Jeder Push auf einen Branch startet jetzt die Prüfkette (vorher nur PRs und `main`). Laufzeit etwa 9 Minuten; bei vielen kleinen Commits begrenzt `cancel-in-progress` den Verbrauch. Freikontingent für private Repositories und die monatliche Zahl der Pages-Auslieferungen im kostenlosen Plan sind **zu prüfen**; bei Engpass: `paths-ignore` für reine Doku-Commits auf Nicht-`main`-Branches (Entscheidung PO).
- Kein Cloudflare-Kommentar mit Vorschau-Adresse mehr im PR (der kam von der GitHub-App); die Adresse steht in der Job-Zusammenfassung des Laufs.
- Der rote Check „Workers Builds“ der alten Worker-Verknüpfung (STATUS.md) ist unabhängig hiervon; er verschwindet mit der App-Verbindung.
- Funktioniert die Git-Anbindung wieder, bleibt A1 trotzdem sinnvoll (getesteter Build). Zurück zur Git-Integration geht nur mit einem neuen Pages-Projekt, falls B2 gewählt wurde (Direct-Upload-Projekte lassen sich nicht nachträglich mit Git verbinden – **zu prüfen**).
- Hosting-Neutralität bleibt: `dist/` unverändert; nur `scripts/deploy/` und der Job `deploy` sind Cloudflare-spezifisch.
