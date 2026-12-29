---
id: US-023
titel: Auslieferung vom Mac absichern
feature: F-05
prioritaet: soll
status: fertig
nfr: [NFR-02, NFR-08]
---

# US-023: Auslieferung vom Mac absichern

**Als** PO und Betreiber **möchte ich**, dass die Auslieferung vom Mac nur den Build hochlädt, der zum ausgecheckten Stand gehört, für die Produktion nur den aktuellen `main` von GitHub, und dass eine vollständige Anleitung jeden Schritt nennt, **damit** nie versehentlich ein veralteter Stand in die Produktion geht und ich ohne Rückfragen ausliefern kann.

Anlass: Bei der Auslieferung von 0.3.0 am 2026-12-28 wurde zuerst der Build von 0.2.0 hochgeladen. Vor `scripts/deploy/deploy.sh` lief kein `npm run build`, und das Skript lädt nur das vorhandene `dist/` hoch. Ein Schaden entstand nicht, Produktion zeigte weiter 0.2.0. Außerdem hing der lokale Git-Spiegel des PO hinter GitHub zurück; `main` musste direkt per SSH geholt und der richtige Klon auf dem Mac unter mehreren gesucht werden.

Bezug: US-018 (Auslieferungsskript, Rauchtest), US-019 (bash 3.2 auf dem Mac), US-008 (Update-Hinweis), ADR-0010 (Direkt-Upload, „ausgeliefert wird, was geprüft wurde“), Qualitätsziel 1, `docs/manual/hosting-cloudflare.md`.

## Begriffe
- **Build-Kennung:** eine kleine Datei in `dist/`, die `npm run build` erzeugt, mit genau drei Angaben: vollständiger Commit-Hash (40 Zeichen), Version aus `package.json`, Merkmal „Arbeitskopie beim Bauen verändert“ (ja/nein). Sie wird mit ausgeliefert und ist hinter Cloudflare Access abrufbar.
- **Passend:** Der Commit-Hash der Build-Kennung ist gleich `git rev-parse HEAD`. Die Version allein genügt nicht, weil mehrere Commits dieselbe Version tragen.
- **Verändert:** `git status --porcelain` ist nicht leer (geänderte, vorgemerkte und neue, nicht ignorierte Dateien).
- **`main` von GitHub:** der Branch `main` des Repositorys auf GitHub, direkt von dort frisch geholt, unabhängig davon, wohin `origin` des Klons zeigt (z. B. auf einen Spiegel).
- **Produktion / Vorschau:** wie in US-018 (`DEPLOY_BRANCH=main` bzw. jeder andere Wert).

## Nachweisarten
Jedes Akzeptanzkriterium nennt am Ende, wie es nachgewiesen wird:
- **[Prüfkette]**: automatisch in `scripts/check.sh` (Stufe 29 bzw. Selbsttests unter `scripts/deploy/`, Stufe 30 für den Precache). Testnamen `US-023/AK-n`. Die Tests von `deploy.sh` nutzen eine Wrangler-Attrappe und temporäre Git-Repositories, nie den Zustand der echten Arbeitskopie und nie das Netz.
- **[Handtest PO]**: auf dem Mac bzw. iPhone; Ergebnis mit Datum im Pull Request und in `docs/plan/STATUS.md`.
- **[Erster Lauf Actions]**: erst nachweisbar, wenn GitHub Actions wieder genutzt werden; blockiert die Story nicht.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** eine Build-Kennung mit einem anderen Commit als `HEAD`, **wenn** `scripts/deploy/deploy.sh` läuft, **dann** endet es mit Exit-Code ≠ 0 vor jedem Aufruf von Wrangler; die deutsche Meldung nennt den Commit des Builds, den ausgecheckten Commit (je mindestens 7 Zeichen) und den Befehl `npm run build`. Das gilt auch, wenn beide Commits dieselbe Version tragen. Es gibt keine Möglichkeit, die Prüfung zu übergehen, und das Skript baut nie selbst. [Prüfkette]
- **AK-2:** **Gegeben** ein `dist/` ohne Build-Kennung, mit unlesbarer oder unvollständiger Build-Kennung (z. B. ein Build von vor dieser Story), **wenn** `deploy.sh` läuft, **dann** endet es mit Exit-Code ≠ 0 vor jedem Aufruf von Wrangler und nennt `npm run build`. [Prüfkette]
- **AK-3:** **Gegeben** eine passende Build-Kennung, eine nicht veränderte Arbeitskopie und bei Produktion ein erfüllter AK-13, **wenn** `deploy.sh` läuft, **dann** lädt es hoch, übergibt Wrangler den geprüften Commit als `--commit-hash` (auch ohne `GITHUB_SHA`) und nennt vor dem Upload Commit, Version und Ziel (Produktion oder Vorschau mit Branchname). [Prüfkette]
- **AK-4:** **Gegeben** eine beim Ausliefern veränderte Arbeitskopie **oder** eine Build-Kennung mit „beim Bauen verändert“, **wenn** `deploy.sh` für die Produktion läuft, **dann** bricht es vor jedem Aufruf von Wrangler ab und nennt, was zutrifft, und beim Ausliefern die Anzahl betroffener Dateien; **wenn** es für eine Vorschau läuft, **dann** warnt es mit denselben Angaben und lädt hoch. [Prüfkette: je ein Fall für geänderte und neue Datei, für „beim Bauen verändert“ bei inzwischen sauberer Arbeitskopie, für Produktion und Vorschau]
- **AK-5:** **Gegeben** die Auslieferung über GitHub Actions (US-018), **wenn** der Job `deploy` das Artefakt `dist` desselben Laufs ausliefert, **dann** trägt das Artefakt die Build-Kennung mit `GITHUB_SHA` und „nicht verändert“, und die Prüfungen bestehen ohne zusätzlichen Workflow-Schritt und ohne zusätzlichen Zugang. [Prüfkette: Test von `deploy.sh` mit `GITHUB_ACTIONS`, `GITHUB_SHA`, `GITHUB_OUTPUT` und Attrappe; Erster Lauf Actions]
- **AK-6:** **Gegeben** die Anleitung `docs/manual/auslieferung-mac.md`, **wenn** die Prüfkette sie prüft, **dann** enthält sie in dieser Reihenfolge je einen Abschnitt mit Befehl und erwartetem Ergebnis zu: richtigen Klon wählen und Herkunft prüfen (`git remote -v`), `main` per SSH direkt von GitHub holen, Commit mit dem Release-Tag vergleichen, `npm ci` (Projekt und `scripts/deploy`), `npm run build`, Cloudflare-Variablen so setzen, dass der Schlüssel nicht im Shell-Verlauf landet, `deploy.sh` ausführen, Ergebnis prüfen (hochgeladene Dateien, Adresse, Update-Hinweis auf dem iPhone); sie enthält weder Schlüssel noch Account-ID. [Prüfkette: Dokumentprüfung mit je einem positiven und negativen Beispiel]
- **AK-7:** **Gegeben** die Anleitung, **wenn** der PO sie bei der nächsten Auslieferung in der Standard-Shell des Mac (zsh) befolgt, **dann** kommt er ohne Rückfrage und ohne nicht genannten Befehl bis zum geprüften Ergebnis, und der Schlüssel steht danach nicht im Verlauf. [Handtest PO]
- **AK-8:** **Gegeben** eine Arbeitskopie ohne Git (z. B. entpacktes ZIP) oder ohne installiertes `git`, **wenn** `npm run build` läuft, **dann** gelingt der Build mit einer Build-Kennung ohne Commit; **wenn** dort `deploy.sh` läuft, **dann** bricht es vor jedem Aufruf von Wrangler ab und nennt das fehlende Git-Repository als Grund. [Prüfkette]
- **AK-9:** **Gegeben** zwei Commits, die sich nur in Dateien außerhalb der App unterscheiden (z. B. `docs/`), **wenn** beide gebaut werden, **dann** ist die Versionskennung in `dist/sw.js` gleich (kein Update-Hinweis allein wegen der Build-Kennung, US-008); die Build-Kennung steht nicht im Precache und enthält keinen Zeitstempel, sodass derselbe Commit dieselbe Kennung ergibt. [Prüfkette: Unit-Test Precache und Kennung]
- **AK-10:** **Gegeben** die ausgelieferte Build-Kennung, **wenn** ihr Inhalt geprüft wird, **dann** enthält sie ausschließlich die drei Angaben aus „Begriffe“: keine Dateinamen, Pfade, Branch-, Rechner- oder Personennamen. [Prüfkette]
- **AK-11:** **Gegeben** die vorinstallierte bash 3.2 von macOS, **wenn** `deploy.sh` die Prüfungen aus AK-1 bis AK-4, AK-8 und AK-13 ausführt, **dann** verhält es sich wie unter Linux; ein Fehler eines Prüfbefehls führt nie dazu, dass die Prüfung als bestanden gilt. [Prüfkette: Selbsttest mit fehlschlagendem `git`; Handtest PO: erste Auslieferung vom Mac]
- **AK-12:** **Gegeben** `docs/manual/hosting-cloudflare.md` sowie Release Notes und Handtest des nächsten Releases, **wenn** sie gelesen werden, **dann** verweisen sie auf die Anleitung, und die Aussage „Sobald der Release-Pull-Request nach `main` gemergt ist, baut Cloudflare automatisch neu“ ist durch den heutigen Weg ersetzt. [Prüfkette: Verweis und entfernte Aussage in `hosting-cloudflare.md`; Review für Release Notes und Handtest]
- **AK-13:** **Gegeben** eine Produktions-Auslieferung außerhalb von GitHub Actions, **wenn** `deploy.sh` läuft, **dann** holt es vor jedem Aufruf von Wrangler `main` von GitHub frisch und lädt nur hoch, wenn `HEAD` genau diesem Commit entspricht. Weicht `HEAD` ab (älter, neuer oder anderer Stand), bricht es ab und nennt beide Commits. Schlägt das Holen fehl (kein Netz, kein Zugriff, Branch fehlt), bricht es mit einer deutschen Meldung ab, die sagt, dass `main` von GitHub nicht geholt werden konnte; ein früher geholter Stand zählt nie als Ersatz. Bei einer Vorschau entfällt die Prüfung. Ein Release-Tag wird nicht verlangt. [Prüfkette: temporäre Repositories mit lokalem Bare-Remote, ohne Netz; Fälle gleich, älter, neuer, veralteter `origin`-Spiegel, Holen schlägt fehl, Vorschau; Handtest PO: erste Auslieferung vom Mac per SSH]

## Hinweise

### Entscheidungen PO (2026-12-28)
1. Passt der Build nicht zum Commit, bricht `deploy.sh` ab; es gibt keinen Notausgang, und das Skript baut nie selbst (ADR-0010).
2. Veränderte Arbeitskopie: Produktion bricht ab, Vorschau warnt und lädt hoch.
3. Veralteter Klon: Produktion nur, wenn `HEAD` dem frisch geholten `main` von GitHub entspricht; kein Release-Tag als Bedingung.
4. Die Build-Kennung ist eine kleine Datei in `dist/`, hinter Cloudflare Access abrufbar, nur mit Hash, Version und Merkmal „verändert“.
5. AK-7 bis AK-12 bestätigt. Nachweise [Erster Lauf Actions] blockieren die Story nicht.

### Befunde und Abgrenzung
- **Prüfkette vor der Auslieferung (nicht Teil dieser Story):** Vor der Auslieferung läuft auf dem Mac keine Prüfkette. ADR-0010 (Notweg), ADR-0011 (R1) und US-018/AK-17 setzen lokal grünes `scripts/check.sh` voraus; auf dem Mac sind laut README bekannte WebKit-Tests rot. Diese Story prüft nur, welcher Stand ausgeliefert wird.
- **GitHub Actions:** AK-13 gilt dort nicht, weil der Job den Stand selbst von GitHub auscheckt und keinen Zugang zum Nachholen hat (`persist-credentials: false`). Das erneute Ausführen eines älteren Laufs (US-018/AK-17) bleibt möglich.
- **Quelle für AK-13:** das Repository, aus dem ausgeliefert wird, direkt auf GitHub per SSH (nicht ein lokaler Spiegel). Die Adresse steht nur als Einstellung `DEPLOY_MAIN_URL` auf dem Mac, in Code, Tests und Doku nur als Platzhalter (ADR-0013). Eine für Tests umstellbare Adresse darf in der Anleitung nicht als Umgehung vorkommen.
- **Rauchtest:** `smoke.sh` kommt ohne Service Token (US-021) nicht durch Cloudflare Access; die Anleitung prüft das Ergebnis deshalb von Hand.
- **Update-Hinweis:** Er erscheint nur, wenn sich App-Dateien geändert haben (US-008). Die Anleitung muss das sagen.
- **Anmeldung bei Cloudflare:** `deploy.sh` verlangt Token und Account-ID; der Notweg in US-018/AK-17 und ADR-0010 nennt `wrangler login`. Die Anleitung beschreibt nur den Weg über `deploy.sh`.
- **Überschneidung mit US-018/AK-16:** `hosting-cloudflare.md` beschreibt noch die Git-Integration. US-023 korrigiert nur die falsche Aussage und verlinkt (AK-12); die Neufassung bleibt bei US-018.
- **Bestehende Tests:** Die `deploy.sh`-Tests aus US-018 brauchen künftig eine Build-Kennung und Test-Repositories.
- **INVEST:** Unabhängig lieferbar (baut auf dem vorhandenen Stand von US-018 auf); verhandelbar (Dateiname und Format der Kennung offen); wertvoll (verhindert veraltete Auslieferung); schätzbar; **Größe M**, keine Teilung; testbar außer AK-7 (Handtest).
- AK-7 wird von `scripts/trace.sh` nur erfasst, wenn ein Test ihn nennt; für Handtest-AKs ist das noch ungeklärt (`docs/plan/STATUS.md`).
- **Freigabe 1 (PO, 2026-12-28):** Plan `docs/plan/US-023.md` und ADR-0013 angenommen. Notweg in US-018/AK-17 (3) auf `deploy.sh` nach der neuen Anleitung umgestellt. US-023 wird erst nach dem Handtest der Anleitung (AK-7) `fertig`.
- **Stand 2026-12-28:** umgesetzt; Abnahme Runde 2 bestanden, Review `docs/review/US-023-review.md` ohne offene Blocker. Status bleibt `in-arbeit` bis zum Handtest der Anleitung (AK-7) durch den PO.
- **Projektabschluss (Entscheidung PO, 2026-12-29):** Es wird nicht mehr ausgeliefert, der Handtest der Anleitung (AK-7) entfällt deshalb. AK-7 ist nur durch den Teilnachweis in der Prüfkette belegt. Status `fertig`, enthalten im Abschluss-Release 0.3.1 (nicht ausgeliefert; Produktion bleibt eingefroren auf 0.3.0).
