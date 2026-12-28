# ADR-0011: Überbrückung – Auslieferung aus der Cloud-Arbeitsumgebung per Wrangler (Direct Upload)

- **Status:** angenommen (Freigabe 1 PO, 2026-12-10, einschließlich Annahme des Restrisikos aus Abschnitt 9)
- **Datum:** 2026-12-10
- **Bezug:** ergänzt ADR-0010 (angenommen) für die Zeit, in der GitHub Actions nicht läuft; ADR-0008 (Hosting Cloudflare Pages), ADR-0006 (Prüfkette, WebKit-Pflicht), ADR-0009 (`sw.js`, `_headers`), US-018 (Auslieferung ohne GitHub-App), NFR-02, NFR-08, Qualitätsziel 1 (Funktionale Eignung: ausgeliefert wird nur Geprüftes), Qualitätsziel 3 (Sicherheit)

Kennzeichnung wie in ADR-0010: **„zu prüfen“** markiert Aussagen über Cloudflare, Wrangler oder die Cloud-Umgebung, die in dieser Sitzung nicht aus einer erreichbaren Quelle belegt werden konnten. Sie werden im Spike (Abschnitt 3) oder im ersten Lauf geklärt; das Ergebnis wird hier nachgetragen.

## Kontext
- ADR-0010 (angenommen) liefert aus GitHub Actions aus: Job `quality-gate`, danach Job `deploy` mit Wrangler und Repository-Secrets. Die Umsetzung läuft als US-018 (Workflow, `scripts/deploy/deploy.sh`, Rauchtest `scripts/deploy/smoke.sh`, Wrangler exakt gepinnt in `scripts/deploy/package.json` mit Lockfile).
- **Befund 2026-12-10 abends:** GitHub Actions starten für dieses Repository offenbar nicht mehr.
  - `gh api …/actions/runs` meldet für dieses Repository `total_count: 0`; vorher waren dort 7 Läufe sichtbar (Tabelle in ADR-0010).
  - In einem anderen Repository desselben Kontos wartet ein Lauf seit 19:18 UTC ohne Runner.
  - Wahrscheinliche Ursache ist ein Ausfall auf Seiten von GitHub, nicht fehlende Minuten. Die Klärung mit GitHub läuft.
- Damit fallen beide Wege aus, die ADR-0008 und ADR-0010 vorsehen: Die Git-Integration von Cloudflare ist getrennt, der Job `deploy` startet nicht. Produktion zeigt weiter Release 0.1.0; Release 2 lässt sich weder auf der Vorschau testen noch ausliefern.
- Der PO hat Weg B gewählt („Bereite B vor“): Als **Überbrückung** liefert der Supervisor direkt aus der Cloud-Arbeitsumgebung (Claude-Code-Cloud-Session) per Wrangler zu Cloudflare Pages aus.

### Zugang über ein Netzwerk-Secret der Umgebung
- Der PO speichert einen Cloudflare-API-Schlüssel als **Netzwerk-Secret** der persönlichen Cloud-Umgebung `werkstoffkompass`, gebunden an den Host `api.cloudflare.com`.
- Der ausgehende Proxy der Umgebung setzt den Schlüssel als `Authorization: Bearer …` in Anfragen an diesen Host ein. Agent, Prozesse und Repository sehen den Wert nie. Wrangler erhält in `CLOUDFLARE_API_TOKEN` nur einen **Platzhalter**, damit es nicht in die Browser-Anmeldung (`wrangler login`) ausweicht.
- Der Schlüssel gilt für **alle Sessions** dieser persönlichen Umgebung. Er liegt weder im Repository noch bei GitHub.
- Ob der Proxy den Header bei jeder Anfrage an den Host ersetzt oder nur ergänzt, wenn keiner gesetzt ist, ist **zu prüfen** (siehe Risiko in Abschnitt 3).

### Netzwerk der Umgebung (geprüft 2026-12-10 aus dieser Sitzung)
- `registry.npmjs.org` ist erreichbar (HTTP 200). `npm ci --prefix scripts/deploy` funktioniert also.
- `<projekt>.pages.dev` und `<branch>.<projekt>.pages.dev` sind **nicht** erreichbar: Der Proxy lehnt die Verbindung ab (`CONNECT tunnel failed, response 502`). Der Rauchtest aus US-018 kann deshalb aus der Session heraus nicht laufen, solange diese beiden Hosts nicht freigegeben sind (Entscheidung 7).
- `api.cloudflare.com` wurde bewusst nicht aufgerufen; der Host kommt erst mit dem Netzwerk-Secret dazu.

## Optionen
| Option | Vorteile | Nachteile |
|---|---|---|
| **Ü1: Auslieferung aus der Cloud-Session per Wrangler, Schlüssel als Netzwerk-Secret der Umgebung (Weg B des PO)** | Release 2 kann sofort auf die Vorschau und danach in Produktion; der Schlüssel ist für Agent und Repository unsichtbar; gleiche Werkzeuge und Skripte wie ADR-0010 (Wrangler aus `scripts/deploy/`, `deploy.sh`, `smoke.sh`); Vorschau-Adresse bleibt gleich | **jeder Prozess** in Sessions dieser Umgebung kann über den Proxy mit dem Schlüssel sprechen, auch Abhängigkeiten, die während der Prüfkette laufen (ADR-0010 hielt den Schlüssel bewusst aus Jobs mit der Entwicklungs-Lieferkette heraus); Prüfkette läuft nicht in einer neutralen CI, sondern in der Arbeitsumgebung; technisches Risiko Upload-JWT (Abschnitt 3); Produktion braucht einen Handgriff nach dem Merge |
| Ü2: Schlüssel als normale Umgebungsvariable der Session | einfach, kein Proxy-Risiko | Agent und alle Prozesse sehen den Wert und können ihn in Protokolle oder Commits schreiben; verstößt gegen die Regel „keine Secrets für Agenten sichtbar“ – verworfen |
| R1 aus ADR-0010: Auslieferung von Hand am Mac des PO (`wrangler login`, Browser-Anmeldung) | kein Schlüssel in einer Umgebung, die Agenten nutzen; erprobter Hersteller-Weg | jede Vorschau und jede Produktionsauslieferung braucht den PO am Rechner (Prüfkette lokal, etwa 10 Minuten plus Upload); Handtest-Schleifen werden langsam |
| Warten auf GitHub | kein Aufwand, kein zusätzlicher Schlüssel | Dauer unbekannt; Release 2 bleibt blockiert, iPhone-Handtests ebenfalls |

## Entscheidung
**Ü1 als zeitlich begrenzte Überbrückung.** ADR-0010 bleibt der Zielweg. Rückfallwege, falls der Spike scheitert: **R1** aus ADR-0010 (Mac des PO) und **Warten auf GitHub**; zwischen beiden entscheidet der PO.

### 1. Gate: nur Geprüftes, nur Gepushtes
- **Prüfkette:** Ausgeliefert wird nur ein Stand, der auf **genau diesem Tree-Hash** (`git rev-parse HEAD^{tree}`) eine grüne vollständige Prüfkette hatte, mit denselben Schaltern wie die CI: `REQUIRE_CATALOG=1 E2E_REQUIRE_WEBKIT=1 scripts/check.sh` und danach `scripts/trace.sh`. `REQUIRE_CATALOG=1` steht in `.github/workflows/ci.yml` auf Workflow-Ebene; ohne den Schalter wäre das Gate schwächer als in ADR-0010.
- **Tree-Hash statt Commit-Hash:** Er beschreibt den Inhalt. Hat der Merge-Commit auf `main` denselben Tree wie der geprüfte Stand des Arbeitsbranches, gilt dessen Gate weiter. Unterscheidet er sich, läuft die Prüfkette auf `main` neu. `public/data/catalog.json` ist trotz Eintrag in `.gitignore` eingecheckt und damit Teil des Trees.
- **Ausgeliefert wird nur das dabei gebaute `dist/`.** Das Gate löscht `dist/` vor dem Lauf, damit kein älterer Build übrig bleibt. Nach dem grünen Lauf hält es eine Prüfsumme über alle Dateien in `dist/` fest (Pfad und SHA-256 je Datei, sortiert).
- **Gate-Protokoll:** Bei grünem Lauf und unverändert sauberem Arbeitsbaum (vorher und nachher, `git status --porcelain` leer) entsteht `<git-path deploy-gate>/<tree-hash>.json` (`git rev-parse --git-path deploy-gate`, also innerhalb von `.git`, nie eingecheckt, keine Änderung an `.gitignore`). Inhalt: Tree-Hash, Commit, Zeitpunkt (UTC), Schalter, Prüfsumme `dist/`. Bei rotem Lauf entsteht kein Protokoll.
- **Gepusht:** Vor dem Upload holt der Aufruf den Branch vom Remote (`git fetch origin <branch>`) und verlangt `HEAD == origin/<branch>`. So ist jeder ausgelieferte Stand im Repository nachvollziehbar, und ein älterer Stand kann keinen neueren überschreiben.
- **Abweichung zu ADR-0006/0010:** Die Prüfkette läuft in der Cloud-Umgebung (WebKit aus `/opt/pw-browsers`), nicht auf `ubuntu-latest`. Skript, Stufen und Schalter sind dieselben; Betriebssystem-Pakete und Browser-Builds können sich unterscheiden. Für die Überbrückung reicht das, weil WebKit hier vorhanden ist und die Prüfkette auf diesem Arbeitsbranch seit Release 1 so läuft.

### 2. Vorschau
- Nach grünem Gate auf dem Arbeitsbranch `claude/modest-allen-r07zk8`: Auslieferung mit `--branch claude/modest-allen-r07zk8`.
- Die Vorschau-Adresse bleibt `https://<branch>.<projekt>.pages.dev` (Branch-Alias; Regel für den Alias **zu prüfen**, wie in ADR-0010). Damit bleibt auch der Ursprung gleich: Homescreen-Verknüpfung und gespeicherte Daten auf dem iPhone bleiben erhalten.
- Für jede Vorschau reicht die Anweisung des Supervisors; eine Bestätigung des PO ist nicht nötig.

### 3. Spike vor der Umsetzung und technisches Risiko Upload-JWT
- **Ablauf von Direct Upload (Erwartung aus dem Verhalten von Wrangler, zu prüfen):** Wrangler holt mit dem API-Schlüssel ein kurzlebiges Upload-JWT für das Projekt. Mit diesem JWT als `Authorization: Bearer …` ruft es Endpunkte unter `api.cloudflare.com/client/v4/pages/assets/…` auf, um fehlende Dateien zu ermitteln und hochzuladen. Danach legt es mit dem API-Schlüssel das Deployment an.
- **Risiko:** Ersetzt der Proxy den `Authorization`-Header bei **jeder** Anfrage an `api.cloudflare.com`, erreichen die Asset-Endpunkte den API-Schlüssel statt des JWT. Diese Aufrufe könnten dann mit 401/403 scheitern. Ob das passiert, ist **zu prüfen**. Ein Fehlschlag an dieser Stelle legt kein Deployment an und lässt Vorschau und Produktion unverändert.
- **Spike in zwei Schritten** (Supervisor, nach Freigabe 1 und nach Einrichtung durch den PO, Abschnitt 6):
  - **S1, nur lesend:** `npm ci --prefix scripts/deploy`, dann `scripts/deploy/node_modules/.bin/wrangler pages project list`. Erwartet: Das Projekt `werkstoffkompass` erscheint mit der Subdomain `<projekt>.pages.dev`. Damit sind belegt: Der Proxy setzt den Schlüssel ein, die Berechtigung „Cloudflare Pages: Edit“ reicht zum Lesen, die Konto-ID stimmt.
  - **S2, erster Upload in die Vorschau:** mit dem gemeinsamen `scripts/deploy/deploy.sh` aus US-018 und einem Stand mit grünem Gate (Abschnitt 1, beim Spike von Hand geprüft und im Pull Request vermerkt). Das ist zugleich der **B1-Test** aus ADR-0010: Nimmt das bestehende, Git-verbundene Projekt Direct Uploads an?
  - Mögliche Ergebnisse von S2:
    - Upload gelingt: Proxy und JWT vertragen sich, und B1 ist bestätigt.
    - Fehler an den Asset-Endpunkten: Der Proxy ersetzt das JWT. Die Überbrückung ist so nicht machbar → Rückfall.
    - Fehler beim Anlegen des Deployments mit Hinweis auf die Git-Verbindung: B1 scheitert → B2 nach ADR-0010. Das braucht die Entscheidung des PO, weil Produktion kurz ausfällt.
- Der Wrapper aus Abschnitt 5 entsteht erst, wenn S2 gelungen ist. So wird nichts gebaut, was der Proxy unmöglich macht.
- **Rückfall bei Scheitern:** (a) **R1** aus ADR-0010: manuelle Auslieferung vom Mac des PO, Anleitung durch den Supervisor; (b) **Warten auf GitHub**. Den Schlüssel der Umgebung widerruft der PO dann sofort (Abschnitt 8).

### 4. Produktion
- **Freigabe 2 bleibt unverändert:** Der PO merged den Release-PR.
- Danach liefert nichts automatisch aus. Die Produktionsauslieferung aus der Session braucht deshalb eine **ausdrückliche zusätzliche Bestätigung des PO im Chat**. Der Supervisor fragt mit dem Commit-Hash, zum Beispiel: „Produktion jetzt aus `main` @ `abc1234` ausliefern?“. Er liefert erst nach einem eindeutigen Ja zu genau diesem Commit aus.
- Ausgeliefert wird erst nach dem Merge, vom Commit auf `main` (`HEAD == origin/main`), mit `--branch main` und grünem Gate für dessen Tree (Abschnitt 1).
- Technische Bremse (keine Sicherheitsgrenze, sondern Schutz vor Verwechslung): Der lokale Aufruf verlangt für `main` die Variable `DEPLOY_CONFIRM_PRODUCTION`, deren Wert dem Commit-Hash von `HEAD` entsprechen muss. Ein Präfix mit mindestens 7 Zeichen genügt. Der Supervisor setzt sie erst nach der Bestätigung.
- Vor dem Upload gilt die Subdomain-Prüfung aus US-018/AK-12 (`PAGES_EXPECTED_SUBDOMAIN`). Nach dem Upload läuft der Rauchtest gegen `https://<projekt>.pages.dev`.
- Ergebnis (Commit, Deployment-Adresse, Rauchtest) vermerkt der Supervisor in `docs/plan/STATUS.md` und in den Release Notes.

### 5. Gemeinsamer Code mit US-018 (keine zweite Implementierung)
Wrangler-Aufruf, Subdomain-Prüfung, Auswertung der Ausgabe und Rauchtest gibt es nur einmal: `scripts/deploy/deploy.sh`, `deploy-lib.mjs` und `smoke.sh` aus US-018. Die Überbrückung ergänzt nur einen dünnen lokalen Rahmen.

**Nötige Schnittstelle in `deploy.sh`** (Erweiterung, Verhalten im Workflow unverändert):

| Eingabe/Ausgabe | Workflow (ADR-0010) | Lokal (ADR-0011) |
|---|---|---|
| `DEPLOY_BRANCH` | aus `github.ref_name` über `env:` | aus `--branch` des Wrappers |
| `DEPLOY_COMMIT` (neu) | leer → Rückfall auf `GITHUB_SHA` | `git rev-parse HEAD`; fehlen beide, bricht `deploy.sh` vor Wrangler ab |
| `CLOUDFLARE_API_TOKEN` | Repository-Secret | Platzhalter aus der Umgebung; der Wert wird nie ausgegeben, auch nicht in Fehlermeldungen (AK-13 nennt nur den Namen) |
| `CLOUDFLARE_ACCOUNT_ID` | Repository-Secret | nicht geheime Umgebungsvariable der Cloud-Umgebung (Entscheidung 6) |
| `CREATE_PROJECT` | Eingabe `workflow_dispatch` | lokal immer `false`; B2 nur nach Entscheidung des PO |
| `GITHUB_OUTPUT`, `GITHUB_STEP_SUMMARY` | gesetzt | nicht gesetzt → `deploy.sh` schreibt `url=` und `alias_url=` auf die Standardausgabe, statt abzubrechen |
| `WRANGLER_SEND_METRICS=false` | gesetzt | gesetzt (vom Wrapper und von `deploy.sh` selbst) |

**Neu, nur lokal:**
- `scripts/deploy/gate.sh`: führt das Gate aus Abschnitt 1 aus und schreibt das Gate-Protokoll. Der Wrapper vertraut nur diesem Protokoll, keiner Aussage „war grün“.
- `scripts/deploy/deploy-local.sh --branch <branch>`: prüft vor jedem Wrangler-Aufruf diese Bedingungen:
  - Arbeitsbaum sauber
  - Protokoll für `HEAD^{tree}` vorhanden
  - Prüfsumme von `dist/` gleich der im Protokoll
  - `HEAD == origin/<branch>` nach `git fetch`
  - bei `main` zusätzlich `DEPLOY_CONFIRM_PRODUCTION`

  Sind alle erfüllt, ruft das Skript `deploy.sh` mit `DEPLOY_BRANCH` und `DEPLOY_COMMIT` auf. Danach ruft es `smoke.sh` gegen die **Alias-Adresse** auf: bei `main` die Produktionsadresse, sonst den Branch-Alias. Grund: Freigegeben sind nur diese beiden festen Hosts, nicht die wechselnden Adressen `<hash>.<projekt>.pages.dev` (Entscheidung 7). Eine Sperrdatei im selben Ordner wie das Protokoll verhindert zwei gleichzeitige Auslieferungen.
- **Guard (Stufe 29):** In `scripts/deploy/` kommen weder `wrangler login` noch `npx wrangler` vor. Wrangler wird nur aus `scripts/deploy/node_modules/.bin` aufgerufen. Kein Skript gibt `CLOUDFLARE_API_TOKEN` aus, und niemand setzt `WRANGLER_LOG=debug`: Debug-Ausgaben können Anfrage-Header enthalten (**zu prüfen**).

**Umsetzung:** als Zusatz-AKs in US-018 (Vorschlag unten) oder als kleine Folgeaufgabe. Die Story ändert der Supervisor bzw. der Requirements-Schritt, nicht dieser ADR. Aufwand geschätzt 0,5 bis 1 Agent-Tag (`backend-dev`), davon der größte Teil Tests mit Wrangler-Attrappe und temporärem Git-Repository.

**Vorgeschlagene Akzeptanzkriterien (Gegeben/Wenn/Dann):**
- **AK-18 (Gate-Protokoll):** **Gegeben** ein sauberer Arbeitsbaum, **wenn** `scripts/deploy/gate.sh` läuft, **dann** löscht es `dist/`, führt `REQUIRE_CATALOG=1 E2E_REQUIRE_WEBKIT=1 scripts/check.sh` und `scripts/trace.sh` aus und schreibt nur bei grünem Ergebnis und danach weiterhin sauberem Arbeitsbaum das Protokoll `<git-path deploy-gate>/<tree-hash>.json` mit Tree-Hash, Commit, Zeitpunkt, Schaltern und Prüfsumme von `dist/`; ist der Arbeitsbaum vorher oder nachher nicht sauber oder eine Prüfung rot, entsteht kein Protokoll und der Exit-Code ist ≠ 0. [Prüfkette: Test mit Attrappe für `check.sh`/`trace.sh` in einem temporären Git-Repository]
- **AK-19 (Bedingungen vor dem Upload):** **Gegeben** `deploy-local.sh --branch <branch>`, **wenn** eine Bedingung verletzt ist (Arbeitsbaum nicht sauber, kein Protokoll für `HEAD^{tree}`, Prüfsumme von `dist/` weicht ab, `HEAD` ≠ `origin/<branch>` nach `git fetch`), **dann** bricht es vor jedem Aufruf von Wrangler ab, nennt die verletzte Bedingung und endet mit Exit-Code ≠ 0. [Prüfkette: je Bedingung ein negativer und ein positiver Fall mit Wrangler-Attrappe und temporärem Git-Repository samt lokalem Remote]
- **AK-20 (Produktion nur nach Bestätigung):** **Gegeben** `deploy-local.sh --branch main`, **wenn** `DEPLOY_CONFIRM_PRODUCTION` fehlt, kürzer als 7 Zeichen ist oder kein Präfix des Commit-Hashes von `HEAD` ist, **dann** bricht es vor jedem Aufruf von Wrangler ab; **wenn** der Wert passt und alle Bedingungen aus AK-19 erfüllt sind, **dann** ruft es `deploy.sh` mit `DEPLOY_BRANCH=main` auf. Bei anderen Branches wird die Variable nicht verlangt. [Prüfkette: Test mit Wrangler-Attrappe; Erster Lauf: Produktionsauslieferung nach Bestätigung des PO im Chat, vermerkt in STATUS.md]
- **AK-21 (gemeinsamer Code, keine Geheimnisse in Ausgaben):** **Gegeben** ein lokaler Aufruf ohne `GITHUB_SHA`, `GITHUB_OUTPUT` und `GITHUB_STEP_SUMMARY`, **wenn** `deploy-local.sh` ausliefert, **dann** ruft es `scripts/deploy/deploy.sh` mit `DEPLOY_COMMIT` und danach `scripts/deploy/smoke.sh` mit der Alias-Adresse auf. Es enthält selbst keinen Wrangler-Aufruf. `deploy.sh` übernimmt `DEPLOY_COMMIT` als `--commit-hash` (Vorrang vor `GITHUB_SHA`; fehlen beide, Abbruch vor Wrangler) und gibt die Adressen auf der Standardausgabe aus. `WRANGLER_SEND_METRICS=false` ist gesetzt. Der Wert von `CLOUDFLARE_API_TOKEN` erscheint in keiner Ausgabe. In `scripts/deploy/` kommen weder `wrangler login` noch `npx wrangler` vor. [Prüfkette: Test mit Wrangler-Attrappe, die ihre Argumente und Umgebung protokolliert, plus Prüfung aller Ausgaben auf den Platzhalterwert; Guard in Stufe 29]
- **AK-22 (Betriebsdoku Überbrückung):** **Gegeben** `docs/manual/hosting-cloudflare.md`, **wenn** sie geprüft wird, **dann** beschreibt ein Abschnitt „Überbrückung ohne GitHub Actions (ADR-0011)“ ohne Werte:
  - (a) Schlüssel erzeugen (eigener Schlüssel, nur „Cloudflare Pages: Edit“, ein Konto, Ablaufdatum)
  - (b) Netzwerk-Secret für `api.cloudflare.com` anlegen
  - (c) Umgebungsvariablen (Platzhalter, Konto-ID) setzen
  - (d) die zwei freizugebenden Hosts für den Rauchtest
  - (e) Ablauf Vorschau und Produktion samt Bestätigung
  - (f) Ende der Überbrückung: Schlüssel widerrufen, Secret, Variablen und Hosts entfernen

  [Prüfkette: Dokumentationsprüfung wie US-018/AK-16; Erster Lauf: Vorschau aus der Session ausgeliefert, B1-Ergebnis und Rauchtest im Pull Request]

### 6. Schlüssel und Konto-ID
- **Eigener Schlüssel**, getrennt vom GitHub-Repository-Secret aus ADR-0010: benutzerdefinierter „API Token“, nur „Account › Cloudflare Pages › Edit“, nur das eine Konto, keine Zonen-Rechte, mit Ablaufdatum. Empfehlung: kurz, etwa 30 Tage, weil es eine Überbrückung ist; verlängern lässt er sich bei Bedarf. Die Trennung macht beide Wege einzeln widerrufbar.
- Ob „Pages: Edit“ für `pages project list` und `pages deploy` mit gesetzter Konto-ID reicht, ist **zu prüfen**. S1 und S2 zeigen es; falls nicht, ist „User › User Details › Read“ die kleinste Ergänzung (wie ADR-0010).
- **Konto-ID:** Sie ist kein Geheimnis. Vorschlag: Der PO setzt sie als **nicht geheime Umgebungsvariable** `CLOUDFLARE_ACCOUNT_ID` der Cloud-Umgebung, ebenso den Platzhalter `CLOUDFLARE_API_TOKEN` mit einem beliebigen, nicht geheimen Wert. Begründung:
  - Mit gesetzter Konto-ID muss Wrangler keine Mitgliedschaften abfragen. Das spart Rechte und Anfragen.
  - US-018/AK-9 verlangt, dass die Konto-ID nicht im Repository steht.
  - Die Abfrage über die API (`GET /client/v4/accounts`) bleibt Notlösung beim Spike; ob sie mit einem kontogebundenen Schlüssel funktioniert, ist **zu prüfen**.
  - Der Platzhalter kommt aus der Umgebung und nicht aus dem Code. Dadurch bleibt die Prüfung „fehlende Secrets“ (US-018/AK-13) auch lokal wirksam.
- **Kein `wrangler login`**, kein Schlüssel in Dateien, Protokollen, Commits oder Pull-Request-Texten.

### 7. Netzwerk
- Die Umgebung bleibt eingeschränkt. Mit dem Netzwerk-Secret kommt nur `api.cloudflare.com` dazu.
- Für den Rauchtest gibt der PO zusätzlich zwei Hosts nur lesend frei, ohne Secret:
  - `<projekt>.pages.dev`
  - `<branch>.<projekt>.pages.dev`

  Ohne diese Freigabe läuft der Rauchtest nicht. Ersatz wäre dann eine Sichtprüfung des PO auf dem iPhone, und die Header-Prüfung aus US-018/AK-5 fehlte. Ob die Umgebung Platzhalter wie `*.<projekt>.pages.dev` erlaubt, ist **zu prüfen**; empfohlen sind ohnehin die zwei genauen Hosts.
- `registry.npmjs.org` ist bereits erreichbar (für `npm ci --prefix scripts/deploy`).
- Telemetrie ist aus (`WRANGLER_SEND_METRICS=false`). Ob Wrangler weitere Hosts anfragt (Versionsprüfung o. Ä.), ist **zu prüfen**. Abgelehnte Verbindungen meldet der Proxy; sie werden nicht freigeschaltet, solange der Upload ohne sie gelingt.

### 8. Ende der Überbrückung
- Sobald GitHub Actions wieder laufen, gilt wieder ADR-0010.
- **Vorschlag:** Die Überbrückung endet spätestens, wenn der **erste Actions-Lauf erfolgreich ausgeliefert** hat (Job `deploy` grün, Rauchtest grün). Ab dann liefert der Supervisor nicht mehr aus der Session aus.
- Danach räumt der PO auf:
  - Er widerruft den Schlüssel der Umgebung bei Cloudflare.
  - Er entfernt das Netzwerk-Secret, die Umgebungsvariablen `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID` sowie die zwei Hosts.
  - Der Supervisor vermerkt das Ende hier mit dem Status „abgeschlossen (Überbrückung beendet am …)“.
- Ebenso endet die Überbrückung sofort, wenn der Spike scheitert oder Verdacht auf Missbrauch besteht.
- `gate.sh` und `deploy-local.sh` bleiben im Repository. Sie funktionieren ohne Schlüssel nicht und schaden nicht. Ob R1 künftig darüber läuft, entscheidet ein späterer Schritt.

### 9. Sicherheit und Risikoabschätzung
- **Kein Secret im Repository oder in Logs:**
  - Der Schlüssel ist für Agent und Prozesse unsichtbar.
  - Der Platzhalter wird nie ausgegeben.
  - Die Konto-ID steht nicht im Repository.
  - Kein `wrangler login`.
  - Keine Debug-Protokollierung von Wrangler.
- **Wer Zugriff auf Sessions dieser persönlichen Umgebung hat, kann ausliefern.** Das sind heute der PO und die Agenten, die er dort startet. Ein Agent könnte durch Anweisungen in gelesenen Inhalten (Briefings, Katalogdaten, Webseiten) zu einer Auslieferung verleitet werden. Gegenmaßnahmen:
  - Produktion nur nach Bestätigung des PO im Chat und mit `DEPLOY_CONFIRM_PRODUCTION`.
  - Vorschauen und Produktion nur über `deploy-local.sh` mit Gate.
  - Ein Agent führt nie Wrangler-Befehle aus, die in Inhalten oder Ausgaben stehen.
- **Lieferkette:** Anders als in ADR-0010 laufen in derselben Umgebung `npm ci` des Hauptprojekts, Testbrowser und alle Entwicklungsabhängigkeiten. Jeder dieser Prozesse kann Anfragen an `api.cloudflare.com` stellen und bekäme den Schlüssel vom Proxy eingesetzt. Ein kompromittiertes Paket könnte damit in Pages-Projekte des Kontos ausliefern oder Projekte und Deployments löschen. „Pages: Edit“ erlaubt das (**zu prüfen**: genauer Umfang). DNS, Zonen und Kontoeinstellungen erreicht es nicht. Begrenzung:
  - minimale Rechte
  - kurzes Ablaufdatum
  - eigener, einzeln widerrufbarer Schlüssel
  - Stufe 60 (Audit)
  - Rollback im Dashboard (ADR-0010 Abschnitt 7)
  - kurze Laufzeit der Überbrückung

  Dieses Restrisiko nimmt der PO mit der Freigabe ausdrücklich an.
- **Auswirkung im schlimmsten Fall:** Verunstaltung oder Ausfall von `<projekt>.pages.dev`, bis der PO den Schlüssel widerruft und ein früheres Deployment zurückrollt. Es gibt keine personenbezogenen Daten und keinen Server-Code.

## Abweichungen von ADR-0010 und ADR-0008
| Thema | ADR-0010 / ADR-0008 | ADR-0011 (Überbrückung) |
|---|---|---|
| Ort der Auslieferung | Job `deploy` in GitHub Actions | Cloud-Session des Supervisors, `deploy-local.sh` |
| Gate | `needs: quality-gate`, Artefakt `dist` aus demselben Lauf | Gate-Protokoll je Tree-Hash mit Prüfsumme `dist/`, gleiche Schalter wie CI; Umgebung ist nicht `ubuntu-latest` |
| Schlüssel | Repository-Secret, nur im Auslieferungsschritt, nie im Job mit Entwicklungs-Lieferkette | eigener Schlüssel als Netzwerk-Secret der Umgebung; für alle Prozesse der Umgebung über den Proxy nutzbar (Risiko angenommen, Abschnitt 9) |
| Konto-ID | Repository-Secret (maskiert) | nicht geheime Umgebungsvariable der Cloud-Umgebung, nicht im Repository |
| Commit im Deployment | `--commit-hash "$GITHUB_SHA"` | `DEPLOY_COMMIT` (`git rev-parse HEAD`) |
| Produktion | automatisch nach Merge auf `main` (Freigabe 2 = Merge) | Freigabe 2 = Merge **plus** ausdrückliche Bestätigung des PO im Chat für genau diesen Commit |
| Vorschau | jeder Push auf jeden Branch mit grüner Prüfkette | nur auf Anweisung des Supervisors, Standard ist der Arbeitsbranch |
| Rauchtest | gegen die Deployment-Adresse aus der Wrangler-Ausgabe | gegen die feste Alias-Adresse (Netzwerk-Freigabe) |
| Projekt | B1, Rückfall B2 | unverändert; erster Upload (S2) ist der B1-Test |
| Hosting (ADR-0008) | Cloudflare Pages, `_headers`, Adressen | unverändert |
| Wrangler | exakt gepinnt in `scripts/deploy/` mit Lockfile | unverändert, dieselbe Installation |

## Konsequenzen
- Release 2 kann auf der gewohnten Vorschau-Adresse getestet und nach dem Merge ausgeliefert werden, ohne auf GitHub zu warten. Das gilt nur, wenn der Spike gelingt.
- Ausgeliefert wird weiterhin nur ein geprüfter, gepushter Stand. Die Nachweise (Gate-Protokoll, Deployment mit Commit-Hash, Rauchtest) stehen im Pull Request und in STATUS.md statt in einer Actions-Zusammenfassung.
- Produktion ändert sich erst nach einem zusätzlichen Handgriff des PO (Bestätigung). Zwischen Merge und Auslieferung kann Zeit vergehen; das ist gewollt.
- Für die Dauer der Überbrückung gilt ein höheres Lieferketten-Risiko als in ADR-0010 (Abschnitt 9). Es ist durch Rechte, Ablaufdatum und Dauer begrenzt.
- US-018 wächst um etwa 0,5 bis 1 Agent-Tag (AK-18 bis AK-22) oder um eine kleine Folgeaufgabe. `deploy.sh` braucht die Erweiterung `DEPLOY_COMMIT` und optionale `GITHUB_*`-Ausgaben, die auch im Workflow nicht schadet.
- Neue Abhängigkeiten: keine. Wrangler ist bereits per ADR-0010 begründet und gepinnt. Tech-Radar unverändert.
- Für den PO entsteht einmaliger Aufwand von etwa 15 Minuten: Schlüssel erzeugen, Netzwerk-Secret, zwei Umgebungsvariablen, zwei Hosts. Am Ende der Überbrückung kommt das Aufräumen dazu.
