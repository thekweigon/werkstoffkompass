# Bautagebuch Werkstoffkompass

Quelle für Teil 2 (Kapitel 7–14). Jeder Schritt mit Datum, Uhrzeit, Dauer, was zu sehen war, Stolpersteine und Zitate von Klaus. Nur echte Erlebnisse; nichts nachträglich glätten.

## Kapitel 7 – Die Fabrik einrichten

Entscheidungen (09.12.2026): Learnings-Branch der Vorlage zuerst zusammenführen; Arbeit in einer Cloud-Sitzung („Werkstoffkompass mobile app“); Klaus legt alles selbst an, Claude liest die Bausitzung und das Repo nur lesend mit und protokolliert. Zitate von Klaus im Buch: Rechtschreibung geglättet, Inhalt und Stil unverändert; Rohtexte bleiben wörtlich.

| Nr. | Schritt | Wer | Start | Dauer | Was zu sehen war | Stolpersteine | Zitat/Notiz |
|---|---|---|---|---|---|---|---|
| A | Learnings der Vorlage zusammenführen (Pull Request `claude/learnings-…` → `main` in software-fabrik, 2 Commits, u. a. PO-Playbook) | Klaus | 09.12. 17:28 MEZ (PR #1 erstellt) | ca. 1 Minute bis zum Merge (17:29) | Pull Request mit 15 geänderten Dateien; Merge-Commit auf main; Playbook jetzt auf main | keine | Klaus: „A ist gemergt – alles korrekt?“ (Kontrolle beim Supervisor) |
| B | Repo `werkstoffkompass` aus der Vorlage anlegen („Use this template“, privat) | Klaus | 09.12. 17:36 MEZ | wenige Minuten (inkl. Rückfrage) | privates Repo, nur Branch `main`, ein „Initial commit“ mit allen Dateien der Vorlage inkl. Playbook | Rückfrage: Option „Include all branches“? → aus lassen, nur `main` nötig (Tipp für Kap. 7). Hinweis: Die Vorlage kommt als ein einziger Commit ohne die Geschichte der Vorlage. | |
| C | Claude-Code-Cloud-Sitzung mit dem neuen Repo starten (Zugriff der Claude-App auf das Repo prüfen) | Klaus | 09.12. ca. 17:40 MEZ | | Sitzung gestartet (Angabe Klaus) | keine: Repo erschien in der Auswahl, ausgewählt, kein zusätzlicher Zugriff nötig (vermutlich, weil die Claude-App bereits Zugriff auf alle Repos des Kontos hat – nicht geprüft) ⟦prüfen, ob das für Leser mit eingeschränkter App-Freigabe anders ist – Kasten „Achtung“ in Kap. 7⟧ | |
| D | Erste Unterhaltung mit dem Supervisor | Klaus | 09.12. 17:42 MEZ | Antwort nach ca. 14 Sekunden | Intro von Klaus (Name, Sprache, Du, Rolle als PO); Team liest selbstständig Playbook, Vorlagen, Tech-Radar und antwortet mit Projektstand, nächstem Schritt (Vision) und sechs Fragen (Zweck, Zielgruppe, Kern, Daten/Lizenzen, Plattform/offline, Randbedingungen); kündigt ADR für mobile Technik zur Freigabe 1 an | Tech-Radar der Vorlage hat keine Vorgabe für mobile Apps (Team erkennt es selbst) | Wortlaut in `bau/kap07-rohtexte.md` |

## Kapitel 8 – Die Vision schreiben

Quelle: Bausitzung „Werkstoffkompass mobile app“ und Arbeitsbranch `claude/modest-allen-r07zk8`. Wortlaut in `bau/kap08-rohtexte.md`.

| Nr. | Schritt | Wer | Start | Dauer | Was zu sehen war | Stolpersteine | Zitat/Notiz |
|---|---|---|---|---|---|---|---|
| V1 | Sprache und Anrede in die Hausordnung | Klaus → Team | 09.12. 17:47 MEZ | Antwort nach ca. 12 s | neuer Abschnitt „Kommunikation mit dem Product Owner“ in `CLAUDE.md`, Commit „Projekt: …“ auf dem Arbeitsbranch, noch kein PR | keine | „Halte Sprache und Anrede in der CLAUDE.md fest.“ (Gegenmittel zu A6) |
| V2 | Briefing zur Vision (7 Stichpunkte) | Klaus | 17:55 MEZ | ca. 8 min Schreiben; Entwurf nach ca. 20 s | `docs/vision.md` als Entwurf | – | Punkt 7: Fokus auf Release 1, aber „bestimmende Fragen“ zu Erweiterungen erbeten |
| V3 | Rückfragen des Teams | Team | 17:56 MEZ | ca. 40 s nach dem Briefing | 4 Fragen: iOS-Weg (PWA empfohlen), Ausbau, Server (statische Daten empfohlen), Werkstoffgruppen | Team erkennt selbst: Linux-Cloud ohne Mac/Xcode → PWA statt App-Store-App | – |
| V4 | Antworten von Klaus | Klaus | 18:02 MEZ | ca. 6 min | 2/2 Empfehlungen angenommen; Katalog auf Stähle, nichtrostende Stähle, Aluminium eingegrenzt; Ausbau: alle Optionen plus fünf eigene Ideen | – | eigene Ausbauideen u. a. Sprachsteuerung, Integration mit einer Partner-Anwendung, RFA-Geräte, KI-Recherche |
| V5 | Vision fertig, Team geht weiter | Team | 18:02–18:04 MEZ | Vision nach ca. 13 s aktualisiert | Vision mit Entscheidungen und „Absehbaren Erweiterungen“, „Offene Punkte: Keine“; danach ungefragt Features F-01/F-02 und Stories US-001–004 als Entwurf, Prüfung durch die Anforderungsanalyse gestartet (→ Kap. 9) | Abweichungen vom Buchplan (Handelsname, Import, Tablet) – siehe Rohtexte | – |


## Kapitel 9 – Das erste Briefing: von der Idee zur User Story

Quelle: Bausitzung „Werkstoffkompass mobile app“ und Arbeitsbranch `claude/modest-allen-r07zk8`. Wortlaut in `bau/kap09-rohtexte.md`.

| Nr. | Schritt | Wer | Start | Dauer | Was zu sehen war | Stolpersteine | Zitat/Notiz |
|---|---|---|---|---|---|---|---|
| S1 | Features und Stories aus der Vision ableiten | Team (ungefragt) | 09.12. 18:03 MEZ | ca. 1 min nach den Vision-Antworten | F-01 Werkstoffrecherche, F-02 Mehrsprachigkeit; US-001 bis US-004 als Entwurf (Commit 18:03); Auftrag an die Anforderungsanalyse („Triff KEINE fachlichen Annahmen“) | Kein eigenes Briefing für die Stories nötig; `/story` nicht sichtbar genutzt | Supervisor weist früh auf Grenzen der Web-App für spätere Geräteanbindung hin (kein Web Bluetooth in Safari) |
| S2 | Anforderungsanalyse | Team (Analyst) | 18:03 MEZ | ca. 2 ¾ min | AK in Wenn-Dann-Form, getrennt testbare AK geteilt, Randfälle ergänzt („bitte bestätigen“), INVEST geprüft, keine Teilung nötig (S, M, S–M, S–M); NFR-Vorschläge: Vorlage-NFRs ohne Server/Personendaten ersetzt | – | „als Formulierung entschieden, nicht als Fachregel. Bitte kurz prüfen“ |
| S3 | Rückfragen an Klaus | Team → Klaus | 18:06 und 18:08 MEZ | Antworten nach ca. 1 ½ min bzw. 45 s | 7 Fragen in 2 Runden (4 + 3): Sortierung, Suche inkl. Vergleichsnamen, Gehaltsschreibweise, Elementfilter, fr-Varianten, Beta-Hinweis, NFRs | – | 7 von 7 Empfehlungen angenommen |
| S4 | Offenlegung des Supervisors | Team | 18:09 MEZ | – | Supervisor gibt zu, ergänzte AK ohne Rückfrage als bestätigt übernommen zu haben, und legt die Liste offen | Grenzüberschreitung, selbst erkannt und offengelegt | „Das ist eine fachliche Entscheidung, die bei dir liegt.“ |
| S5 | Stories geprüft | Team | 18:09–18:10 MEZ | ca. 7 min vom Entwurf bis „geprüft“ | 4 Stories mit 42 AK, Status `geprueft`; NFR-01/04 entfernt, NFR-03 ergänzt, NFR-05 bis NFR-11 neu; Qualitätsziele gefüllt; Commit 18:09:57; Architekt startet (ADRs, Prüfkette, Pläne) | Kein Pull Request bisher | Nächster Schritt: Freigabe 1 inkl. Hosting-Frage |

Letztes ausgewertetes Ereignis der Bausitzung: 09.12.2026, 18:10:22 MEZ

## Notiz 09.12.2026 – Demodaten

Klaus bat im Buchfenster darum, dem Repo Demodaten bereitzustellen. Befund: Das Team hat die Demodaten nach Freigabe 1 bereits als Aufgabe T2 eingeplant (Datenanalyse; 40–50 Werkstoffe, Format nach ADR-0002, nur Fakten aus öffentlich zugänglichen Datenblättern, keine Normtexte, keine ShareAlike-Quellen, jede URL geprüft, Nachweis in `docs/data/katalog-quellen.md`). Entscheidung Klaus: Das Team macht es; Claude (Buchfenster) greift nicht ein, protokolliert und legt danach eine fachliche Stichprobe zur Prüfung vor. Fürs Buch: Freigabe 1 war offenbar schon erteilt (ADR-0002 „angenommen (Freigabe 1 durch PO, 2026-12-09)“) – Protokoll zu Kapitel 10 steht noch aus.

## Notiz 09.12.2026, abends – Demodaten geliefert

Klaus entschied im Bauchat: „Die Daten werden euch von einem anderen KI Team bereitgestellt“ (18:30 MEZ); das Team passte den Plan an (T2 ohne `catalog.json`, Lieferung per Pull Request, Lizenz und Quellen verantwortet das liefernde Team). Im Buchfenster bat Klaus: „Bitte liefere dem werkstoffkompass team die demodaten asap.“ Geliefert als Pull Request #1 (Branch `demodaten` → Arbeitsbranch des Teams): 41 Werkstoffe nach ADR-0002, Quellennachweis `docs/data/katalog-quellen.md`. Ehrliche Grenze: Grenzwerte aus allgemeinem Fachwissen, nicht einzeln gegen Normen geprüft (Quellen aus der Umgebung nicht abrufbar, Proxy blockiert); fachliche Stichprobe durch Klaus offen. Fürs Buch: ein Fall „Daten kommen von außen“ – Liefervertrag (Schema) zuerst, dann Lieferung per Pull Request.
Geprüfte Entscheidungen von Klaus bei Freigabe 1 (laut Repo): ADR 0001–0007 angenommen; Gruppenreihenfolge Stähle, Nichtrostend, Aluminium; Kurzname „Werkstoffe“; Hosting offen bis vor dem Release; iPhone-Handtest (ca. 10 min) vor dem Release.
Nachtrag: Klaus erwartete die vollständige, automatische Zulieferung („Ich hätte vom Lieferteam die automatische Zulieferung in kürzester Zeit erwartet.“). Das Lieferteam hatte zunächst nur den Pull Request angelegt, aber das Bauteam nicht benachrichtigt (keine automatische Verbindung zwischen Sitzungen; Lieferteam war als Beobachter eingestellt). Übergabe-Nachricht an das Bauteam nachgeholt (09.12.2026). **Lehre fürs Buch (Kap. 11 / 15):** Eine Lieferung besteht aus Ergebnis *und* Übergabe. Im Liefervertrag festlegen: Format, Ablageort, Prüfung, *wer wen wie benachrichtigt*.

## Notiz 09.12.2026 – Transparenz ohne Projektmanagement-Tool

Klaus fragte im Buchfenster nach Transparenz („wie sehe ich den Überblick über die Features und deren Umsetzung bzw. Stories“) und ob GitHub die PM-Plattform sei. Befund: Der Status in den Story-Dateien hinkt hinterher (alle „geprüft“, obwohl US-001 in Umsetzung ist). Entscheidung Klaus: „Ich folge allen deinen Ratschlägen“ → Auftrag an das Bauteam (Nachricht aus dem Buchfenster): Regel in CLAUDE.md und `docs/plan/STATUS.md` als laufend gepflegte Übersicht; kein Projects-Board vorerst. Für Kap. 11: drei Wege zur Transparenz (fragen, Statusseite, Übersicht für andere) und GitHub Issues/Projects/Milestones als mögliche, aber nachgeordnete Ansicht.

## Notiz 09.12.2026, 18:59 – Rückmeldung und Neulieferung der Demodaten

Das Bauteam meldete sich per Nachricht beim Datenteam: PR #1 geprüft (Schema v1 gültig, alle Datenregeln erfüllt, 19 Elemente DE/FR übersetzt) und auf Wunsch von Klaus integriert. Bitte um Neulieferung nach PO-Entscheidung: Basiselement in `composition` zuerst (so im inzwischen angelegten Liefervertrag `docs/data/katalog-liefervertrag.md`). Hinweis: Quell-URL zeigt aufs private Repo, App zeigt Quelle nur als Text. Neulieferung als PR #2 (vom aktuellen Stand abgezweigt, `check.sh 25 26` grün), Übergabe sofort per Nachricht. Fürs Buch: Zusammenarbeit zweier KI-Teams über Liefervertrag, Pull Request und Nachricht – der PO entscheidet nur Inhalt (Reihenfolge) und Merge.
Nachtrag 09.12.2026: Klaus hat die fachliche Stichprobe bestätigt („Stichprobe passt“); in katalog-quellen.md (PR #2) vermerkt, Bauteam benachrichtigt.
Nachtrag 09.12.2026, 19:08 MEZ: Klaus hat PR #2 gemergt (in den Arbeitsbranch des Teams). PR #1 war bereits um 18:44 gemergt (Integration auf Wunsch von Klaus). Daten mit Basiselement zuerst und bestätigter Stichprobe liegen im Arbeitsbranch. Außerdem hat das Team STATUS.md und die Regel in der CLAUDE.md angelegt (18:59). Klaus ließ den Merge im Buchfenster prüfen („check mal ob ich das richtig gemacht habe“) – Stoff für Kap. 13 und A9 (GitHub als Hürde).

## Notiz 09.12.2026, abends – Hosting (Cloudflare)

Release-PR #3 (v0.1.0) liegt vor; vor dem Merge: Hosting verbinden (Cloudflare), iPhone-Handtest, Katalog prüfen. Beim Einrichten von Cloudflare: Klaus empfindet die Nutzerführung als „Katastrophe“ (ähnlich Google Cloud); die Anleitungen des Teams passten nicht zur aktuellen Oberfläche (Claude „nicht auf dem neuesten Stand“). Stolperstein für Kap. 13/15 – Details beim nächsten Protokoll aus der Bausitzung erheben (welche Schritte, wie gelöst, Dauer).

## Notiz 09.12.2026, 18:00–20:05 UTC – Weg zum Release-PR (Kapitel 11–13)

Rohtexte: `beispiel/bau/kap11-13-rohtexte.md`.

- Abnahme findet Zurück-Fehler (US-003); erster Fix vom Review als Blocker abgelehnt, zweiter sauber über den Router.
- Hosting: Klaus fragt, wozu eine PWA Hosting braucht; Entscheidung Cloudflare Pages (ADR-0008). Stolperstein: versehentlich Worker- statt Pages-Projekt angelegt; Team erkennt es am Build-Befehl. Geister-Check „Workers Builds“ bleibt rot.
- Release-PR #3 angelegt; Merge bleibt Freigabe 2 des PO.
- CI mit WebKit und Vorschau finden Fehler, die lokal nicht sichtbar waren: Überlauf bei 320 px, Wortumbruch mitten im Wort auf Französisch, instabiler Scroll-Test. Regel des Teams: Ursache beheben statt Test wiederholen.
- PO-Freigaben in Kurzform: „iphone test ist ok“, „vergleichsliste ok“, „ja“ (Katalog). Alle fachlichen Punkte erledigt; offen nur Nachtest und Merge.
- Fürs Buch (Kap. 12/13): Barrierefreiheit (200 % Schrift, 320 px) erzeugt die meisten Nacharbeiten; Vorschau-URL als Werkzeug des PO für den Handtest.

## Notiz 09.12.2026, 22:03 UTC – Release 0.1.0 und die letzte Meile

Freigabe 2: Klaus mergt PR #3 um 21:55 UTC (66 Commits, 194 Dateien); Release „Werkstoffkompass 0.1.0“ mit Tag `v0.1.0` um 22:03 UTC; quality-gate und Cloudflare Pages auf `main` grün.

Zeitleiste (UTC, aus den Commits):

| Zeit | Ereignis |
|---|---|
| 16:36 | Erster Commit (Repo aus der Vorlage) |
| 16:56 | Vision (Entwurf) |
| 18:51 | Stories US-001 bis US-004 „fertig“ (Test, Review, Doku) |
| 18:55 | Release-PR #3 angelegt |
| 18:55–21:35 | Hosting einrichten (Cloudflare Pages), CI mit WebKit, Vorschau, Handtest, Review-Korrekturen: 13 Korrektur-Commits |
| 21:35 | Nachtest PO bestanden |
| 21:55 | Merge (Freigabe 2) |
| 22:03 | Release v0.1.0 |

Fürs Buch (Wunsch Klaus, Kap. 13): Bau bis „fertig“ rund 2¼ Stunden, von „fertig“ bis Release rund 3¼ Stunden. Die letzte Meile war länger als der Bau. Treiber: Hosting erst nach „fertig“ entschieden und eingerichtet, Prüfung auf echter Browser-Engine (WebKit) und echtem Gerät erst ab Vorschau, Barrierefreiheit bei 320 px und 200 % Schrift. Als Durchlaufzeit darstellen, nicht als Aufwand des PO (Klaus arbeitet parallel).

## Notiz 09.12.2026 – Testen ohne iPhone (Kapitel 12)

Das Team arbeitet im Linux-Container: kein iPhone, kein Safari, kein Mac. Belege aus dem Bau: WebKit lokal nicht installiert, Tests darin zunächst nur in der CI; erster CI-Lauf mit WebKit rot (Überlauf 2–14 px bei 320 px); Proxy sperrte anfangs `pages.dev`, Team schaltete drei Vorschau-Hosts frei; WebKit später lokal nachinstalliert (Download-Host freigegeben); instabiler WebKit-Scroll-Test – Regel „Ursache beheben statt wiederholen“; Fehler, die nur die echte Vorschau zeigte (Wortumbruch „Élémen-t“). Handtest und Nachtest auf dem echten iPhone durch Klaus, mit Vorschau-URL und Anleitung des Teams.

## Notiz 09.12.2026, 20:05–22:03 UTC – Was das Problem beim Testen genau war (Kapitel 12/13)

Belegte Ursachen (Protokoll 20–22 Uhr, Rohtexte in `beispiel/bau/kap11-13-rohtexte.md`):

1. **Die Zielumgebung fehlte im Arbeitsumfeld des Teams.** Linux-Container ohne iPhone, Safari oder Mac. Lokal lief nur Chromium; WebKit (Engine von Safari) prüfte zunächst nur die CI. Fehler zeigten sich deshalb erst nach dem Push.
2. **Echte Engine-Unterschiede.** Rot nur in WebKit: Kopfzeile 13 px zu breit bei 200 % Schrift; Scrollposition, weil WebKit sie verzögert meldet.
3. **Ein fehlerhafter Test.** Team: „Die App hat also richtig gearbeitet, der Test hat das Falsche erwartet.“ Vorher schlug die Suite etwa jedes zweite bis dritte Mal fehl, danach fünfmal hintereinander grün.
4. **Gegenmittel des Teams.** WebKit lokal nachinstalliert (Download-Host freigegeben); seitdem WebKit-Tests vor jedem Push; nur bei grüner Prüfkette pushen (ein Commit blieb deshalb lokal). Um 21:03 erstmals lokal komplett grün: 703 Tests, 3 übersprungen.
5. **Das echte Gerät bleibt beim PO.** Nachtest auf dem iPhone mit Vorschau-URL und vier Prüfpunkten, Klaus: „Ok“.

Weiter: Reviewer gibt um 21:36 frei; CI um 21:38 erstmals komplett grün. Klaus fragt vom iPhone: „wie lange dauert es noch?“ und „Wie sieht es aus“ – das Team meldet den grünen Stand erst auf Nachfrage (Lehre für Kap. 11: Team soll fertige Zustände von sich aus melden). Freigabe 2: Klaus mergt selbst auf GitHub. Produktion https://<projekt>.pages.dev vom Team geprüft (HTTP 200, Sicherheitsheader, dieselbe Programmdatei wie die getestete Vorschau: „Es ist also genau der Stand, den du getestet hast.“). Tag: Klaus gibt mit „Ja“ frei; Setzen scheitert an der Rechtegrenze der Umgebung (nur Arbeitsbranch). Team: „Das ist eine Sicherheitsgrenze, die ich nicht umgehe.“ Klaus legt das Release v0.1.0 selbst auf GitHub an (22:03).

Bilanz Release 1: 4 Stories, 42 AK (alle mit Test), 703 Tests, 66 Commits im Release-PR.

## Kapitel 10 – Freigabe 1

Quelle: Bausitzung „Werkstoffkompass mobile app“ und Commits auf dem Arbeitsbranch. Wortlaut in `bau/kap10-rohtexte.md`. Uhrzeiten MEZ.

| Nr. | Schritt | Wer | Start | Dauer | Was zu sehen war | Stolpersteine | Zitat/Notiz |
|---|---|---|---|---|---|---|---|
| F1 | Architekt erstellt ADRs, arc42, Prüfkette, Pläne | Team (Architekt) | 09.12. 18:10 MEZ | ca. 14 min bis zum Commit „zur Freigabe“ (18:23) | ADR 0001–0007, Pläne US-001 bis US-004 mit Aufgaben T1 ff., Prüfkette mit zehn Stufen, lokal grün | WebKit fehlt im Container, Download gesperrt – vom Architekten selbst erkannt und als Risiko in ADR-0006 festgehalten | – |
| F2 | Design-Rückfrage | Klaus → Team | 18:17 MEZ | Antwort nach ca. 10 s | Team nennt den spätesten Zeitpunkt (vor der Oberfläche) und stellt fünf Fragen mit Standard, falls nichts vorgegeben wird | – | Klaus: „Wann benötigst du Anforderungen für das Design?“ – Vorgaben: frei, wie iOS-App, Dunkelmodus ja |
| F3 | Vorlage Freigabe 1 | Team | 18:24 MEZ | – | Kurzfassung in Alltagssprache (Lösungsansatz, ADRs, Ablauf Tag 1/2, Abhängigkeiten, zwei Risiken, Arbeitsablauf) plus Dialog mit vier Fragen und Empfehlungen | Prozessabweichung offengelegt: ein gemeinsamer Release-PR statt Branch je Story (Session darf nur auf ihren Branch pushen) | – |
| F4 | Entscheidungen | Klaus | 18:26 MEZ | – | Freigabe mit eigener Antwort; Hosting „Später entscheiden“ (gegen die Empfehlung Cloudflare Pages); Handtest ja; Name „Werkstoffe“ + Kompass | – | „Ich gebe frei und nenne gleich eine Quelle für Demodaten“ |
| F5 | Festhalten und Start | Team | 18:26–18:30 MEZ | Commit nach ca. 10 s; erster Code-Commit 18:30 | ADRs auf „angenommen (Freigabe 1 durch PO, 2026-12-09)“; Entscheidungen im Plan; Frontend-Entwickler baut Gerüst; Datenanalyst wartet auf Quelle | – | Später: Hosting vor dem Release entschieden (Kap. 13); WebKit-Risiko trat ein (Kap. 12) |

## Notiz 09.12.2026 – Release 2 eingebrieft

Klaus bestätigte im Buchfenster den Umfang für Release 2 (E128) und bat: „Kannst du das beim Bauteam einbriefen?“ Briefing per Nachricht aus dem Buchfenster an die Bausitzung: vier Punkte für Release 2 (Offline, Normvergleich im Demokatalog, Vorbereitung der fachlichen FR-Prüfung, Review-Hinweise), Liste „bewusst später“, Vorgehen wie bei Release 1 (Stories, Rückfragen, Freigabe 1 vor Umsetzung, STATUS.md) und Lehren aus Release 1 (früher Handtest, WebKit lokal, fertig von sich aus melden, Release Notes vor Merge prüfen). Startzeitpunkt entscheidet Klaus im Bauchat.

Nachtrag 09.12.2026, 23:46 MEZ: Bauteam bestätigt den Eingang (Release-2-Briefing und Namensregel; Klaus hat beides im Bauchat bestätigt, Namensregel kommt in die CLAUDE.md). Nächster Schritt des Teams: Features und Stories für Release 2 ableiten und prüfen, danach gebündelte Fragen mit Empfehlung an Klaus. Hinweis des Teams zum Tag ist überholt: Release und Tag v0.1.0 existieren bereits (22:03 UTC).

## Kapitel 14 – Release 2 spezifiziert (09.12.2026, abends)

Rohtexte: `beispiel/bau/kap14-rohtexte.md`. Uhrzeiten MEZ.

| Nr. | Schritt | Wer | Zeit | Was zu sehen war | Notiz |
|---|---|---|---|---|---|
| R1 | Briefing Release 2 aus dem Buchfenster (Umfang E128) | Klaus über Buchfenster | ca. 23:35 | Eingang bestätigt | – |
| R2 | Spezifikation Release 2 | Team | 23:57 | 3 neue Features (Offline, Normvergleich, Robustheit und Pflege), 13 Stories US-005 bis US-017, plus eine Story zum Französischen; Reihenfolge: Robustheit → Offline → Normvergleich → Freigabe Französisch; Vorschau und iPhone-Test je Story; Spezifikation erst als PR nach Abschluss-PR #4 | Team ausdrücklich: „Du musst nicht sofort antworten, das hat Zeit bis morgen.“ |
| R3 | 8 Fragen mit Empfehlung | Team → Klaus | 23:57 | Katalog-Aktualisierung offline, App-Update-Hinweis, Bedeutung „Normvergleich“, Formulierung „Näherung ohne Gewähr“, Katalogformat bleibt (AISI, UNS, AA im Liefervertrag), Release 2 wartet nicht auf FR-Prüfung (Beta-Vermerk), Umfang/Reihenfolge (bei Enge Normvergleich verschieben), Kleinigkeiten | Antwortformat „alles wie empfohlen oder nur Abweichungen“ – gelernt aus Release 1 |
| R4 | Entscheidung 1–7 | Klaus | 00:02 | „1–7: Ich folge den Empfehlungen“ | Frage 8 offen, nicht blockierend |
| R5 | Stand | Team | 00:03 | kein Blocker; PR #4 (Abschluss-Doku 0.1.0) mergebereit; Geister-Check „Workers Builds“ nicht mehr aufgetaucht | Hinweis Team „Tag v0.1.0 legst du an“ ist überholt: Release und Tag existieren seit 23:03 |

Fürs Buch (Kap. 14): Das Team setzt Lehren aus Release 1 selbst um (Fragen gebündelt mit Empfehlung, Antwort per „wie empfohlen“, früher Gerätetest, Datei statt Chat). Kap. 14 bleibt Planung; der Bau von Release 2 läuft im Begleit-Repo.
| R6 | Frage 8 beantwortet | Klaus | 09.12., zwischen 00:03 und 00:38 | laut Team „alle Fragen beantwortet“ | Wortlaut nicht im ausgewerteten Ausschnitt |
| R7 | Architektur und Pläne Release 2 | Team (Architekt) | 10.12., 00:38 | Freigabe-1-Vorlage in Alltagssprache, 7 Punkte mit Empfehlung: Offline über eigenen Service Worker (keine fertige Bibliothek), Katalog ganz oder gar nicht im Gerätespeicher, Hinweis statt ungefragtem Neuladen; Offline-Tests über abschaltbaren Testserver, weil die Testwerkzeuge „kein Netz“ in WebKit nicht nachstellen können; iPhone-Handtest Pflicht für US-005 bis US-008; Test-Hilfsmittel nur in der Testumgebung; Lieferung Story für Story auf dem Arbeitsbranch mit Vorschau je Story und einem Release-PR am Ende (Zwischenbranch geht wegen Rechtegrenze nicht, Teil-Merges gingen sofort live); FR-Freigabe erst nach menschlicher Prüfung; Schätzung „etwa 5 bis 6 Arbeitstage plus deine Handtests“ | „vorher beginnt keine Umsetzung“ – Regel aus dem Briefing eingehalten. Für Kap. 12/14: erneut eine Grenze der Cloud-Umgebung (Offline in WebKit nicht simulierbar) → Gerätetest beim PO. Schätzung des Teams in Arbeitstagen fällt auf (Release 1 lief an einem Abend) – nicht kommentieren, bis Ist-Daten da sind |
| R8 | Erinnerung des Teams | Team | 10.12., 10:00 | bestätigt: Release und Tag v0.1.0 angelegt, Geister-Check weg; offen bei Klaus: Merge PR #4, Freigabe 1 Release 2 (Punkte 1–7) | Team meldet von sich aus, wie verabredet |
| R9 | Neuschätzung angefordert | Klaus über Buchfenster | 10.12., vormittags | Klaus hält „5 bis 6 Arbeitstage“ für „absurd hoch gemessen an der Bauzeit“ des Großprojekts; Bitte ans Team: Ist-Daten aus Release 1 (Bau rund 1,5 h nach Freigabe 1, letzte Meile rund 3¼ h), Trennung Teamzeit/Wartezeit auf PO, Bedeutung „Arbeitstag“ offenlegen, Risiken beziffern | Fürs Buch (Kap. 14/15): KI-Schätzungen orientieren sich offenbar an menschlichen Maßstäben – PO fordert Schätzung auf Basis eigener Ist-Daten |
| R10 | Herkunft der Schätzung | Team (Architekt) | 10.12., 00:38 | Bericht des Architekten: „Aufwand etwa 11–12 Agent-Tage, mit Parallelität etwa 5–6 Arbeitstage plus Handtests“ | Die „Arbeitstage“ sind in Agent-Tagen gerechnet – eine Einheit nach menschlichem Muster (A25) |
| R11 | Freigabe 1 Release 2 | Klaus | 10.12., 10:59 | „Ja, freigeben“ auf die Frage „Gibst du Release 2 mit den Punkten 1 bis 7 so frei?“; Team trägt sie in ADR-0009, ADR-Änderungen, arc42 und Plan ein | Freigabe kam vor der Bitte um Neuschätzung |
| R12 | Schritt 1 Robustheit | Team | 10.12., 11:01–11:19 | fünf Entwickler-Agenten parallel an US-014 bis US-017; um 11:16 „Schritt 1 ist vollständig umgesetzt und zusammengeführt, die ersten vier Stories sind gepusht“; Review 11:19 „freigegeben, keine Blocker“ | Ist-Daten: vier kleine Stories in rund einer Viertelstunde – gegenüber „5–6 Arbeitstagen“ für das ganze Release. Push wartete bewusst auf Merge von PR #4 |
| R13 | Merge PR #4 | Klaus | 10.12., 11:12 | auf GitHub, ohne Chatnachricht; Team bemerkt es über die GitHub-Benachrichtigung und zieht den Arbeitsbranch nach; `main` grün, Produktion aktualisiert; Release-2-Arbeit nicht in `main` | Klaus: „Muss ich gerade etwas tun?“ – Team: „Nein, gerade musst du nichts tun.“ Nächster Schritt: iPhone-Handtest mit Vorschau |
