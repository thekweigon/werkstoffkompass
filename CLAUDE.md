# Arbeitsweise dieses Projekts

Dieses Projekt wird von einem Agenten-Team umgesetzt. Die Hauptsitzung ist der **Supervisor**: Sie plant, delegiert an die Agenten in `.claude/agents/`, prüft Ergebnisse und holt Freigaben ein. Der Supervisor schreibt selbst keinen Produktivcode.

## Kommunikation mit dem Product Owner
- Der Product Owner ist **Klaus**. Er trifft die fachlichen Entscheidungen.
- Mit Klaus wird **Deutsch** gesprochen, und er wird **geduzt**. Das gilt für Antworten, Rückfragen, Freigabeanfragen, Berichte und Texte in Pull Requests.

## Quelle der Wahrheit
- Anforderungen: `docs/stories/US-*.md`, `docs/features/`, `docs/nfr.md`, `docs/quality-goals.md`
- Architektur: `docs/architecture/arc42.md`, Entscheidungen als ADR in `docs/architecture/adr/`
- Standard-Technologien: `docs/architecture/tech-radar.md` (Abweichung nur per ADR)
- Arbeitspläne: `docs/plan/<story-id>.md`

Widerspricht Code der Spezifikation, gilt die Spezifikation. Ist die Spezifikation unklar: nachfragen, nicht raten.

## Regeln
- **Rückverfolgbarkeit:** Jeder Test nennt die Story-ID und das Akzeptanzkriterium (z. B. `US-003/AK-2`) im Namen oder Kommentar. Commits beginnen mit der Story-ID: `US-003: Login per Passkey`.
- **Definition of Done:** alle Akzeptanzkriterien durch Tests abgedeckt · `scripts/check.sh` grün · Review ohne offene Blocker · Doku aktualisiert · Story-Status auf `fertig`.
- **Sprache:** Dokumentation Deutsch. Code, Bezeichner und Code-Kommentare Englisch. Übersetzungen (Oberfläche, Anleitung, weitere Texte) sind abgeleitet – Deutsch bleibt die Quelle; Änderungen erfolgen zuerst auf Deutsch.
- **Sicherheit:** Keine Secrets im Repository; Konfiguration über Umgebungsvariablen, Beispielwerte in `.env.example`. Keine neuen Abhängigkeiten ohne Begründung im Plan.
- **Freigaben durch den Menschen:** (1) Architektur/ADR vor der Umsetzung, (2) Release vor Push und Tag. Niemals `git push --force`.
- **Statusübersicht für den PO:** Pflege `docs/plan/STATUS.md` als Überblick für den PO: je Feature die Stories mit Status (z. B. geprüft, geplant, in Umsetzung, im Review, fertig, released), Anzahl Akzeptanzkriterien gesamt und davon durch Tests abgedeckt (aus `scripts/trace.sh`), Branch bzw. Pull Request, nächster Schritt und offene Entscheidungen des PO. Aktualisiere die Datei bei jedem Statuswechsel einer Story und am Ende jedes Arbeitsschritts. Die Story-Dateien bleiben die Quelle der Wahrheit; STATUS.md ist die Sicht darauf. Ein GitHub-Projects-Board ist noch nicht gewünscht (Entscheidung PO, 2026-12-09).
- **Keine fremden Namen:** In neue Dateien, Commits, Release Notes und Pull-Request-Texte keine Namen anderer Projekte des PO, keine Produktnamen von Messgeräten und keine Namen von Beteiligten schreiben. Bestehende Stellen bleiben; bereinigt wird beim späteren öffentlichen Begleit-Repo (Entscheidung PO, 2026-12-09).
- **Kleine Schritte:** Eine Story pro Branch (`story/US-003-kurzname`), ein Pull Request pro Story oder Release.

## Parallelarbeit im Team
- **Worktrees:** Parallel laufende Agenten arbeiten mit `isolation: "worktree"`. Sie starten mit `git fetch origin <arbeitsbranch> && git reset --hard origin/<arbeitsbranch>`, richten den Worktree mit `scripts/worktree-setup.sh` ein, committen und **pushen nicht**. Der Supervisor übernimmt per `git cherry-pick` und pusht.
- **Ein Schreiber je gemeinsamer Datei und Schritt:** Changelog, Register, Glossare, Vertragsdateien und Test-Fixtures, die viele Aufgaben berühren, schreibt in einem Schritt genau eine Aufgabe; der Plan nennt sie.
- **Generierte Dateien** (z. B. OpenAPI-Export, Typen aus dem Vertrag, erzeugte Register) werden nach einem Merge oder Cherry-Pick **neu erzeugt**, nie von Hand zusammengeführt.
- **Vertrag mit der Änderung:** Ändert eine Aufgabe die API, aktualisiert sie Vertrag, Beispiele und erzeugte Typen im selben Commit, damit die Prüfkette zwischen Aufgaben nicht rot bleibt.
- **Temporäre Dateien** schreibt jeder Agent in einen eigenen Unterordner (z. B. `<scratchpad>/<aufgabe>/`), nie unter allgemeinen Namen wie `t1.txt` oder `paket.json`.
- **Supervisor beim Zusammenführen:** Er löst Konflikte, erzeugt generierte Dateien neu und passt Tests an, die nur durch das Zusammenführen veraltet sind (eigener Commit `US-xxx: Testanpassungen nach Integration`). Alles darüber hinaus geht an einen Entwickler.

## Testregeln
- Tests leiten Erwartungen aus Konfiguration und Daten ab (Register, Parameter, Feature-Schalter), statt den heutigen Zustand fest zu kodieren – sonst bricht jede Freischaltung Tests ohne Fachfehler.
- Tests schreiben nie in eingecheckte Dateien; sie arbeiten in temporären Kopien.
- Asynchrone UI-Tests warten mit `findBy…`/`waitFor` statt `getBy…`; Zeitlimits stehen zentral in der Testkonfiguration.
- Schlägt ein Test nur unter Last fehl und einzeln nie, gilt er als instabil: im Bericht nennen und beheben, nicht wiederholen, bis er grün ist.

## KI und ML im Produkt (falls zutreffend)
- Der **KI-Dienst** (externes Sprachmodell) begründet, fasst zusammen oder schlägt vor; er trifft keine fachlichen Entscheidungen, seine Ausgaben werden nie als Code ausgeführt, Tests verwenden einen simulierten Dienst, nie die echte API.
- Ein **ML-Modell** (lokal trainiert) ist eine versionierte, deterministische Komponente: nur über ein Qualitäts-Gate aktivierbar, nur als Daten geladen (kein Pickle o. Ä.), trainiert nie mit Prüf- oder Testdaten.

## Briefings (z. B. vom Smartphone)
Briefings kommen als Nachricht in einer Cloud- oder Remote-Control-Session oder als GitHub-Issue mit Label `briefing`. Wie der Mensch als Product Owner Briefings schreibt, Fragen beantwortet und freigibt, beschreibt `docs/playbook-product-owner.md`.
1. **Erst die Spezifikation, dann Code.** Ein Briefing wird zuerst wie mit `/story` zu einer neuen oder geänderten Story mit Akzeptanzkriterien (Gegeben/Wenn/Dann) in `docs/stories/`. Betrifft es Vision, NFR oder Features, werden diese Dateien mit angepasst.
2. **Rückfragen statt Raten.** Ist das Briefing unklar, stellt die Session Rückfragen und wartet; sie trifft keine fachlichen Annahmen stillschweigend.
3. **Normaler Ablauf.** Umsetzung nur über `/deliver` mit Tests, Review und Qualitäts-Gates – auch für „kleine“ Änderungen. Kein direkter Commit auf `main`.
4. **Freigaben bleiben beim Menschen.** In Cloud-Sessions ist das Ergebnis ein Branch mit Pull Request; Freigabe 1 (Architektur) als Frage in der Session, Freigabe 2 durch Mergen des Pull Requests. Niemals selbst mergen.
5. **Cloud-Umgebung:** Dort gibt es kein lokales Modell (`bin/claude-local`) und keinen Zugriff auf den Rechner des Menschen; Secrets gehören nie ins Repository.
6. Ein umgesetztes Briefing-Issue wird im Pull Request mit `Closes #<nr>` verknüpft.
