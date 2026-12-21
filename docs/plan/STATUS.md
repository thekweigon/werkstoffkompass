# Projektstatus Werkstoffkompass

Stand: 2026-12-21 · **Release 0.2.0 vorbereitet** auf Branch `claude/modest-allen-r07zk8` (Version 0.2.0, Changelog, Release Notes `docs/releases/0.2.0.md`; voller Prüflauf inkl. WebKit grün; Release-PR noch nicht angelegt, Merge durch den PO steht aus) · **Handtest Abschnitt 18 (US-020, inkl. 18.14/F-2) auf dem iPhone bestanden (2026-12-21)** · Produktion läuft weiter mit 0.1.0 (https://<projekt>.pages.dev, hinter Cloudflare Access, dauerhaft) · Repos: intern = `werkstoffkompass-intern` (privat, Hauptquelle GitHub, dann VPS, dann Mac: bestätigt) · GitHub Actions bleibt aus, Auslieferung vom Mac des PO per `scripts/deploy/deploy.sh` (`DEPLOY_BRANCH=main`)

Diese Datei ist die Sicht für den PO. Quelle der Wahrheit bleiben die Story-Dateien in `docs/stories/`, die Pläne in `docs/plan/` und die Prüfkette (`scripts/check.sh`, `scripts/trace.sh`).

## F-01 Werkstoffrecherche

| Story | Titel | Status | AK gesamt | AK mit Test | Nächster Schritt |
|---|---|---|---|---|---|
| US-001 | Werkstoffübersicht | released (0.1.0) | 10 | 10 | – |
| US-002 | Suchen und filtern | fertig (0.2.0); in 0.1.0 released | 15 | 15 | nach Merge `released` |
| US-003 | Werkstoffdetails | released (0.1.0); Korrektur Zeilenumbruch (Handtest 6.7) | 11 | 11 | – (Nachtest 6.7 bestanden 2026-12-12) |

## F-02 Mehrsprachigkeit

| Story | Titel | Status | AK gesamt | AK mit Test | Nächster Schritt |
|---|---|---|---|---|---|
| US-004 | Sprache Deutsch und Französisch | fertig (0.2.0); in 0.1.0 released | 11 | 11 | nach Merge `released` |

## Daten

- Demokatalog (41 Werkstoffe) vom Datenteam geliefert (PR #1), Neulieferung mit Basiselement zuerst (PR #2, Entscheidung PO 2026-12-09) integriert, schemagültig.
- Fachliche Stichprobe durch den PO bestätigt (2026-12-09).
- Vergleichsbezeichnungen geprüft und Katalog für Release 1 freigegeben durch den PO (2026-12-09).
- Handtest auf dem iPhone durch den PO bestanden (2026-12-09, Vorschau Stand 65c29fe); Nachtest nach den Review-Korrekturen bestanden (2026-12-09, Stand ee7d999).

## Nächste Schritte Release 0.2.0

1. Release-PR `claude/modest-allen-r07zk8` nach `main` anlegen (Entwurf liegt vor), Freigabe 2 durch den PO.
2. Merge durch den PO; Tag `v0.2.0` auf `main`.
3. Auslieferung vom Mac (`DEPLOY_BRANCH=main scripts/deploy/deploy.sh`), Commit-Hash gegen den grünen Prüflauf vergleichen.
4. Produktion prüfen (Anmeldung, Katalog, Offline, Symbol).
5. Danach Stories `fertig` auf `released` setzen, US-021 (Rauchtest hinter dem Zugangsschutz) umsetzen, VoiceOver-Handtest (Abschnitte 3 und 15).

## Offene Entscheidungen und Aufgaben des PO

- **Entscheidung PO zu 0.2.0 (2026-12-21):** US-018 (erster Actions-Lauf AK-9, AK-15 bis AK-17) und US-019 (AK-6/AK-7 in `trace.sh`) blockieren das Release nicht; sie betreffen nur Auslieferung und Prüfkette und gelten als bekannte Einschränkung (in den Release Notes). Offen: Wie gelten Doku- und Handtest-AKs in `trace.sh` als erledigt? US-012 und US-013 gelten als fertig; Französisch bleibt Beta bis zur menschlichen Prüfung (US-013).
- Beobachtung Handtest 18.6: Die Rückleitung nach der Anmeldung erfolgt ohne `?login`; kein Fehler, vom PO als Beobachtung vermerkt.
- **Push-Trigger im CI-Workflow (US-018/AK-1):** vorübergehend nur `workflow_dispatch`; GitHub Actions bleibt aus (Entscheidung PO). Zurücksetzen erst, wenn Actions wieder genutzt werden: Push-Trigger in `.github/workflows/ci.yml` und Erwartung in `scripts/deploy/deploy-lib.test.mjs` wiederherstellen.

- **Entscheidung PO 2026-12-16 (Ausnahme von der Sperre):** Symbole und App-Beschreibung werden vom Zugangsschutz ausgenommen (Access „Public path overrides“: `/icons/*`, `/manifest.webmanifest`, für Produktion und Vorschauen). Anlass: Beim Hinzufügen zum Home-Bildschirm zeigte iOS statt des Kompass-Symbols ein Ersatzsymbol „W“, weil der Symbolabruf auf die Anmeldeseite umgeleitet wurde (ADR-0012, Risiko H7). Ausführung durch den PO im Dashboard.

- **Entscheidung PO 2026-12-16 (Plan für Montag 21.12.):** Produktion bleibt 0.1.0; Vorschau zeigt den funktional vollständigen Release-Kandidaten `0.2.0-rc.1` (kein Merge nach `main`, kein Tag vor der Präsentation). Beides über Cloudflare erreichbar und geschützt. Ein eigener Rechner läuft als aktueller Spiegel mit und liefert die Vorschau aus. GitHub Actions pausiert bis nach der Präsentation, damit nichts automatisch ausliefert. Nach 13:00: Handtest Abschnitt 18, US-021, Release-PR, Merge durch den PO, Actions wieder an. Release-Notiz: `docs/releases/0.2.0-rc.1.md`; Prüfliste Französisch erzeugt (`docs/review/fr-pruefliste-3c65e40c06be.md`).

- Die Sperre (bis 2026-12-21, 13:00) ist abgelaufen.
- **Entscheidungen PO 2026-12-15 zu US-020:** Release 0.2.0 geht erst nach US-020 in Produktion; Rauchtest hinter dem Zugangsschutz als eigene Story US-021; „Anmelden“ ohne Netz zeigt „Offline“; Anpassung von Vision/F-03 (Anmeldung, Datenschutz) nach der Präsentation.

- **Zugangsschutz (Stand 2026-12-15):** ADR-0012 „Zugangsschutz per Cloudflare Access“ angenommen (Freigabe 1 PO, 2026-12-15, Variante Z1). Link für die Präsentation am Montag: Produktion (0.1.0). Eingerichtet am 2026-12-15: Produktion, Vorschauen und Hash-Adressen sind geschützt (H2). Die Notfall-Abschaltung wirkt in Sekunden (H9). Die Anmeldung am iPhone klappt (H1 teilweise, H3). Offen: Gegenprobe mit einer nicht eingeladenen Adresse, Einladung verschicken. Offen: Sitzungsdauer bestätigen (Vorschlag 1 Monat), Vision/DSGVO-Formulierung (nach der Präsentation), Service Token für den Rauchtest (US-021, nach der Sperre), Team-Name.

- **Auslieferung (Stand 2026-12-12):** Die Git-Anbindung von Cloudflare Pages war ausgefallen; GitHub Actions starteten nicht (0 Läufe), die Klärung mit GitHub lief. Das Pages-Projekt wurde neu angelegt (Direct Upload, gleiche Adresse). Ausgeliefert wird bis auf Weiteres **vom Mac des PO** (Entscheidung PO 2026-12-11: keine Auslieferung aus der Cloud-Umgebung, keine erlaubte Adresse dafür). Regel (Entscheidung PO 2026-12-12): maßgeblich ist der grüne Linux-Lauf auf genau dem ausgelieferten Commit; der Supervisor nennt bei jeder Auslieferung den Commit-Hash.
- Netzwerk-Secret für `api.cloudflare.com` in der Cloud-Umgebung: wird derzeit nicht genutzt (Upload aus der Umgebung scheitert am Proxy, ADR-0011). Empfehlung: Secret entfernen und den Schlüssel „Cloud-Umgebung Auslieferung“ bei Cloudflare widerrufen, falls Weg B nicht mehr verfolgt wird – Entscheidung PO.
- GitHub-Secret `CLOUDFLARE_API_TOKEN`: am 2026-12-12 durch einen neuen Schlüssel ersetzt (der alte hatte ein Startdatum im Juni 2027). Nachweis erst mit dem ersten Actions-Lauf (US-018/AK-9).
- Entscheidung PO (2026-12-10): Randfälle der Suche mit Punkt bestätigt (US-002 AK-12 bis AK-15); ADR-0010 angenommen, US-018 mit Release 2. ADR-0011 (Überbrückung aus der Cloud-Umgebung) angenommen am 2026-12-10, derzeit nicht genutzt (siehe oben).

- Entscheidung PO (2026-12-10): VoiceOver-Handtest (Abschnitte 3 und 15) erst nach dem Release mit der fertigen Version; Befunde gehen in ein Folge-Release. Protokoll: `docs/releases/handtest-0.2.0.md`

- Alte Worker-Verknüpfung „werkstoffkompass“ bei Cloudflare/GitHub entfernen, falls der rote Check „Workers Builds“ wieder auftaucht
- Release 2: iPhone-Handtest auf der Vorschau fortsetzen (Nachtests 6.7 und „1.4“ bestanden 2026-12-12): Abschnitte 13, 14, 16 sowie 12.1/12.2; Abschnitt 11 bei der nächsten Auslieferung vom Mac; Abschnitt 10 und 12.3 mit vorübergehendem Test-Katalog (Supervisor bereitet vor). Protokoll: `docs/releases/handtest-0.2.0.md`
- Offen vor „fertig“ für US-018/US-019: wie Doku- und Handtest-AKs in `scripts/trace.sh` als erledigt gelten (Vorschlag folgt)
- Entscheidung: Soll die App einen Katalog mit doppelter Quellen-Kennung ablehnen (Empfehlung: ja, als Integritätsregel)? Heute nur Lieferregel in der Prüfkette.
- Später: Wer prüft die französischen Texte, und wird die Prüfliste als Tabellendatei gebraucht?

## Release 0.1.0 (abgeschlossen)

- Merge PR #3 durch den PO (2026-12-09), CI `quality-gate` inkl. WebKit grün, Produktion geprüft (gleicher Build wie die getestete Vorschau)
- Handtest und Nachtest auf dem iPhone durch den PO bestanden; Katalog und Vergleichsbezeichnungen freigegeben

## Release 2 (Freigabe 1 am 2026-12-10)

Vorgehen (Entscheidung PO, Punkt 5): Story für Story auf dem Arbeitsbranch, je Story Vorschau und iPhone-Handtest, am Ende ein Release-PR nach `main`. Reihenfolge und Parallelität: `docs/plan/release-2.md`.

### F-05 Robustheit (Schritt 1)

| Story | Titel | Status | AK gesamt | AK mit Test | Nächster Schritt |
|---|---|---|---|---|---|
| US-014 | Seitentitel je Ansicht | fertig (Review und Abnahme bestanden) | 9 | 9 | nach Merge `released` |
| US-015 | Katalog zur Laufzeit prüfen | fertig (Review und Abnahme bestanden) | 9 | 9 | nach Merge `released` |
| US-016 | Rückfall bei fehlenden Katalogtexten | fertig (Review und Abnahme bestanden) | 8 | 8 | nach Merge `released` |
| US-017 | Pflegepunkte (Actions, Symbol, Kommentar) | fertig (Review und Abnahme bestanden) | 5 | 5 | nach Merge `released` |
| US-018 | Auslieferung per GitHub Actions und Wrangler (ADR-0010) | Workflow, Skripte und Guards umgesetzt (T1, T2); wartet auf funktionierende Actions | 17 | 13 | bleibt `in-arbeit`: erster Actions-Lauf (AK-9), Doku/Rückfall (AK-15 bis AK-17); nicht blockierend, siehe Entscheidungen |
| US-019 | Prüfkette auf macOS, nie falsch grün | umgesetzt, Review bestanden, Mac-Handtest AK-7 bestanden (2026-12-12, 3225a8e) | 7 | 5 | bleibt `in-arbeit`: AK-6/AK-7 (Review, Mac-Handtest bestanden) noch nicht in `trace.sh` erfasst; nicht blockierend |
| US-021 | Rauchtest hinter dem Zugangsschutz | geprüft (2026-12-15) | 6 | 0 | Umsetzung per /deliver; Service Token erst nach der Sperre (21.12.) |

### F-03 Offline, F-04 Entsprechungen, Prüfung Französisch (Schritte 2–6)

| Story | Titel | Status | AK gesamt | AK mit Test | Nächster Schritt |
|---|---|---|---|---|---|
| US-005 | Offline-Gerüst | fertig (Review und Abnahme bestanden) | 8 | 8 | nach Merge `released` |
| US-006 | Katalog offline verfügbar | fertig (Review und Abnahme bestanden) | 12 | 12 | nach Merge `released` |
| US-007 | Katalogstand und Offline-Status | fertig (Review und Abnahme bestanden) | 9 | 9 | nach Merge `released` |
| US-008 | Neuen Katalogstand und App-Version übernehmen | fertig (Review und Abnahme bestanden) | 11 | 11 | nach Merge `released` |
| US-009 | Entsprechungen in anderen Normen | fertig (Review und Abnahme bestanden) | 12 | 12 | nach Merge `released` |
| US-010 | Nach Normsystem filtern | fertig (Review und Abnahme bestanden) | 9 | 9 | nach Merge `released` |
| US-011 | Zwei Werkstoffe vergleichen | zurückgestellt | 12 | 0 | – |
| US-012 | Prüfliste Französisch | fertig (Mechanik, Prüfliste erzeugt) | 8 | 8 | menschliche Prüfung Französisch (Entscheidung PO) |
| US-013 | Französisch nach Freigabe als geprüft | fertig (Mechanik, Review bestanden) | 6 | 6 | Abschluss nach menschlicher Prüfung |
| US-020 | Anmeldung nötig erkennen (ADR-0012) | fertig (2026-12-15); Handtest H8 bestanden 2026-12-21, F-2 auf dem iPhone nicht reproduzierbar | 9 | 9 | nach Merge `released` |

Doku (Changelog, Handtest-Liste, Bedienungsanleitung, README) für die Schritte 2–5 ist ergänzt.

Stabilität: Die seltenen Hänger der Offline-Tests in WebKit sind behoben (Ursache: Header `Cross-Origin-Opener-Policy` im Testserver löst in Playwright-WebKit einen Prozesswechsel aus, der unter Last hängen bleibt; Testserver sendet ihn nicht mehr, Produktion unverändert). Ebenso behoben: `deleteDatabase blocked` in `offline-us-006`. Vollständige Läufe seither ohne Ausfall.

Hinweis: Die Fixtures und Tests für die Prüfkette lassen eine E2E-Grenze für Filter-Reaktionszeit bei 250 ms (Median, Schutz vor groben Regressionen); die verbindliche 100-ms-Messung aus US-010/AK-9 liegt im Unit-Leistungstest.

## Backlog aus dem Review (Hinweise, nicht blockierend)

Alle Punkte sind in Release 2 als US-014 bis US-017 eingeplant.

- Einheitlicher Rückfall bei fehlenden Katalogtexten (Symbol bzw. Kennung statt Schlüssel), relevant für einen späteren Server-Katalog
- `parseCatalog`: Verweise und Eindeutigkeit zur Laufzeit prüfen (für spätere Laufzeitquellen)
- Seitentitel je Ansicht (WCAG 2.4.2, Empfehlung)
- Eigenes maskierbares App-Symbol mit Schutzzone (betrifft nur Android)
- Actions in CI per SHA pinnen
- Kommentar in `src/app/AppShell.tsx` präzisieren: auf iPhones im Hochformat steht der Titel neben dem Umschalter, nicht über der ganzen Leiste zentriert
