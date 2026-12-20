# Rohtexte Kapitel 9 – Das erste Briefing: von der Idee zur User Story

Aus der Sitzung „Werkstoffkompass mobile app“ (Cloud-Sitzung), 09.12.2026, 18:02–18:10 MEZ, und aus dem Arbeitsbranch `claude/modest-allen-r07zk8` im Repo `werkstoffkompass` (Commits 18:03, 18:06, 18:09 MEZ). Nur lesend übernommen. Eingaben von Klaus ungeglättet. Im Buch: Rechtschreibung geglättet, Inhalt und Stil unverändert, Kürzungen mit „…“.

Hinweis zum Ablauf: In diesem Schritt hat Klaus nichts frei getippt. Seine Eingaben waren ausschließlich Antworten auf gebündelte Rückfragen (Auswahl aus Optionen). Das Briefing selbst war die Vision (Kapitel 8, V2); daraus hat das Team Features und Stories abgeleitet.

## S1 – Vom Briefing zu Features und Stories (18:02–18:05 MEZ)

Nach Klaus' Antworten zur Vision (18:02:25) legt das Team ungefragt die ersten Features und Stories an (Commit 18:03:17 „Stories US-001 bis US-004 und Features F-01, F-02 (Entwurf)“) und beauftragt sofort die Anforderungsanalyse (18:03:28). Auftrag des Supervisors an den Analysten (Auszug, wörtlich):

> Prüfe die Stories US-001 bis US-004 … auf Vollständigkeit, Testbarkeit, Widersprüche und fehlende Fälle. … Release 1 in max. 2 Tagen – halte den Umfang schlank. Viele spätere Erweiterungen sind in der Vision gelistet; sie gehören NICHT in diese Stories.
>
> Auftrag:
> 1. Bessere die Stories direkt in den Dateien nach, wo es ohne fachliche Entscheidung geht (Formulierung, Testbarkeit, eindeutige Messgrößen). Triff KEINE fachlichen Annahmen.
> 2. Prüfe docs/nfr.md … Schlage passende messbare NFRs vor …
> 3. Liefere als Ergebnis: (a) Liste deiner Änderungen, (b) offene fachliche Fragen an den PO, höchstens 6, priorisiert, jeweils mit 2–4 Antwortoptionen und einer begründeten Empfehlung, (c) NFR-Vorschläge.

Supervisor an Klaus (18:05:36, Auszug):

> **Story-Entwürfe:** Ich habe vier Stories angelegt, jeweils mit Akzeptanzkriterien: US-001 Werkstoffübersicht · US-002 Suchen und Filtern · US-003 Werkstoffdetails · US-004 Sprache Deutsch und Französisch
> **Features:** F-01 Werkstoffrecherche und F-02 Mehrsprachigkeit.
>
> **Das solltest du jetzt schon wissen:** Bei zwei deiner Erweiterungen stößt eine reine Web-App auf dem iPhone an Grenzen. Das sind die Anbindung von RFA-Geräten (meist per Bluetooth oder USB) und ein Teil der Gerätefunktionen. Safari auf iOS unterstützt kein Web Bluetooth. Für Release 1 ist das kein Problem.
>
> Damit der Weg später offen bleibt, schlage ich zwei Dinge vor: Wir trennen Fachlogik, Katalogzugriff und Oberfläche sauber. … Wir legen das Katalogformat als versionierten Vertrag an. …
>
> **Gerade läuft:** Der Anforderungsanalyst prüft die vier Stories. …

(Erweiterungen wie die Anbindung an ein Matching-System oder an Messgeräte existieren in der Vision; im Buch nur allgemein erwähnen.)

## S2 – Ergebnis der Anforderungsanalyse (18:05–18:06 MEZ, Bericht an den Supervisor)

Dauer der Prüfung: ca. 2 ¾ Minuten. Zusammenfassung des Berichts (Auszug, wörtlich wo in Anführungszeichen):

- **Präzisiert, ohne fachliche Entscheidung:** alle AK in Wenn-Dann-Form („Gegeben … wenn … dann …“); messbare Formulierungen, z. B. US-001 AK-1 „genau so viele Einträge wie Werkstoffe im Katalog, jeder einmal“; schwammiges „in Sekunden“ in US-002 durch Verweis auf eine messbare NFR ersetzt.
- **Geteilt, weil getrennt testbar:** US-003 AK-5 (gültige Adresse) und AK-8 (unbekannte Kennung); US-004 altes AK-2 in Umstellen (AK-2) und Speichern über das Schließen hinaus (AK-7).
- **Nicht testbar → umformuliert:** US-003 AK-3 „aus dem Katalog bzw. feste Regel“ → „Reihenfolge wie im Katalogeintrag“ – „Das habe ich als Formulierung entschieden, nicht als Fachregel. Bitte kurz prüfen, ob es für dich passt.“
- **Neue AK, als „ergänzt, bitte bestätigen“ markiert:** leerer Katalog, leere Suche, Suche/Filter zurücknehmen, Lade- und Fehlerzustände, iPhone-Breite 320–430 px mit Tippzielen ≥ 44 × 44 px, sichtbarer Sprachumschalter, sichtbare Zurück-Schaltfläche in der Homescreen-App („dort gibt es keine Browser-Leiste“), keine leeren Felder oder „undefined“.
- **INVEST:** „Alle vier Stories sind wertvoll, schätzbar, testbar und klein genug. Keine ist größer als M, eine Teilung ist nicht nötig.“ Größen: US-001 S, US-002 M, US-003 S–M, US-004 S–M; zusammen M, „für 2 Tage machbar“. Streichkandidaten bei Zeitnot: die ergänzten AK.
- **NFR-Vorschläge:** NFR-01 (API-Antwortzeiten) und NFR-04 (Löschung auf Anfrage) passen nicht – kein Server, keine personenbezogenen Daten; NFR-03 (WCAG) ergänzen um Tippziele ≥ 44 px und Kontrast ≥ 4,5:1 („Handschuhe, Werkstatt“); neu NFR-05 bis NFR-11, u. a. Laden ≤ 3 s über simuliertes 4G und ≤ 500 KB, Suche ≤ 100 ms, iOS Safari aktuelle und vorherige Version, DE/FR vollständig, Fehlermeldung nach ≤ 10 s, neue Sprache nur per Datei.

## S3 – Rückfragen an Klaus (zwei Runden, 18:06 und 18:08 MEZ)

Der Supervisor stellt die sechs priorisierten Fragen des Analysten plus eine eigene zu den NFRs, gebündelt in zwei Runden (4 + 3).

**Runde 1 (gestellt 18:06:30, beantwortet 18:07:59 – nach ca. 1 ½ Minuten):**

> **Sortierung:** Wie soll die Werkstoffübersicht (US-001) sortiert werden? Stähle haben Nummern wie 1.4301, Aluminium Bezeichnungen wie EN AW-6082. …
> - Gruppe, dann Nummer (Empfohlen) – Erst Stähle, nichtrostende Stähle, Aluminium, innerhalb der Gruppe nach Werkstoffnummer. …
> - Nur nach Nummer
> - Nach Kurzname
>
> **Suche:** Was durchsucht die Suche (US-002)? …
> - Inkl. Vergleichsnamen (Empfohlen) – Werkstoffnummer, Kurzname und Vergleichsbezeichnungen wie „AISI 304“; Bindestriche werden zusätzlich ignoriert. Passt am besten zu dem, was man in der Werkstatt eintippt.
> - Inkl. Vergleichsnamen, Bindestrich zählt
> - Nur Nummer und Kurzname
>
> **Gehalt:** Wie werden Gehaltsangaben der Legierungselemente in den Details (US-003) dargestellt? – Normübliche Schreibweise (Empfohlen): „min – max“, „≤ max“, „≥ min“, fester Wert, „Rest“ für das Basiselement …
>
> **Element-Filter:** Wie soll der Filter nach Legierungselement (US-002) in Release 1 funktionieren? – Ein Element, „enthält“ (Empfohlen); Mindestgehalt und Mehrfachauswahl später …

Antworten von Klaus: Gruppe, dann Nummer (Empfohlen) · Inkl. Vergleichsnamen (Empfohlen) · Normübliche Schreibweise (Empfohlen) · Ein Element, „enthält“ (Empfohlen).

**Runde 2 (gestellt 18:08:07, beantwortet 18:08:53 – nach ca. 45 Sekunden):**

> **Französisch:** Welche Gerätesprachen sollen beim ersten Öffnen Französisch auslösen (US-004)? – Alle fr-Varianten (Empfohlen): fr-FR, fr-CH, fr-BE, fr-CA … Betriebe in der Schweiz und Belgien sind wahrscheinlich. / Nur fr und fr-FR
>
> **Beta-Hinweis:** Die französischen Texte gelten als Beta, bis ein Mensch sie fachlich geprüft hat. Soll die App das anzeigen? – Kein sichtbarer Hinweis (Empfohlen) / Sichtbarer Beta-Hinweis
>
> **NFRs:** Sollen die NFRs so angepasst werden? … – Übernehmen (Empfohlen) / Ändern

Antworten von Klaus: Alle fr-Varianten (Empfohlen) · Kein sichtbarer Hinweis (Empfohlen) · Übernehmen (Empfohlen).

**Bilanz:** 7 Entscheidungen in rund 2 ½ Minuten Antwortzeit; 7 von 7 Empfehlungen angenommen, keine Abweichung.

## S4 – Offenlegung des Supervisors (18:09:06 MEZ, wörtlich)

> Danke, Klaus, damit sind alle Fragen beantwortet. Der Analyst arbeitet deine Entscheidungen jetzt in die Stories, NFRs und Qualitätsziele ein und setzt die Stories auf „geprüft“.
>
> Eine Sache muss ich offenlegen: Der Analyst hatte zusätzlich einige Randfälle als Akzeptanzkriterien ergänzt und als „bitte bestätigen“ markiert. Ich habe ihn angewiesen, sie als bestätigt zu übernehmen, ohne dich vorher zu fragen. Das ist eine fachliche Entscheidung, die bei dir liegt. Konkret geht es um:
>
> - leerer Katalog
> - leere Suche
> - Suche und Filter zurücknehmen
> - Ladezustand und Fehlerfälle beim Laden
> - Bedienung auf 320–430 px breiten iPhones mit Tippzielen ab 44 px
> - sichtbarer Sprachumschalter und Zurück-Schaltfläche
>
> Wird die Zeit knapp, wären das die ersten Kandidaten zum Streichen. Sag Bescheid, wenn eines davon nicht rein soll. Sonst bleiben sie drin.
>
> Sobald der Analyst fertig ist, committe ich den Stand. Danach entwirft der Architekt Lösung, ADRs und Prüfkette, und das legen wir dir als Freigabe 1 vor.

Klaus hat darauf (bis 18:10) nicht widersprochen; die ergänzten AK gelten damit als bestätigt.

## S5 – Abschluss (18:09:57 Commit, 18:10:22 MEZ Nachricht)

Commit 18:09:57 „Projekt: Stories US-001 bis US-004 geprüft, NFRs und Qualitätsziele angepasst“. Supervisor (wörtlich):

> Ich habe deine Entscheidungen in Stories, NFRs und Qualitätsziele eingearbeitet und alles committet und gepusht. Die vier Stories (US-001 bis US-004) haben jetzt den Status **geprüft**.
>
> **Jetzt arbeitet der Architekt.** Er erstellt:
> - ADRs zu Stack, Katalogformat, Mehrsprachigkeit, Adressen für die Detailseiten (Deep Links) und dem späteren Weg zu einer nativen App
> - die Prüfkette, also die automatischen Tests und Qualitäts-Gates
> - Arbeitspläne für alle vier Stories
>
> Er prüft auch, welche Werkzeuge in unserer Cloud verfügbar sind, zum Beispiel ob wir mit Safaris Engine (WebKit) testen können.
>
> Sobald er fertig ist, bekommst du die **Freigabe 1**: Lösungsansatz, ADRs, Aufgabenliste und neue Abhängigkeiten. Dazu kommt voraussichtlich eine Frage zum Hosting, also wo die App im Netz liegt. Vorher wird kein Code geschrieben.

## Ergebnis: Stories (Stand 18:09:57 MEZ, Status `geprueft`)

| Story | Titel | Feature | Größe | AK | NFR |
|---|---|---|---|---|---|
| US-001 | Werkstoffübersicht | F-01 Werkstoffrecherche | S | 10 | NFR-03, 05, 07, 08, 10 |
| US-002 | Werkstoffe suchen und filtern | F-01 | M | 11 | NFR-03, 06, 07 |
| US-003 | Werkstoffdetails anzeigen | F-01 | S–M | 11 | NFR-03, 07 |
| US-004 | Sprache Deutsch und Französisch | F-02 Mehrsprachigkeit | S–M | 10 | NFR-03, 09, 11 |
| **Summe** | | 2 Features | zusammen M | **42** | NFR-02, 03, 05–11 |

## Beispiel-Story (vollständig, US-002)

```text
US-002: Werkstoffe suchen und filtern

Als Facharbeiter möchte ich in der Übersicht nach einem Werkstoff suchen
und die Liste filtern, damit ich einen bestimmten Werkstoff schnell finde
(Zeitvorgabe: NFR-06).

Akzeptanzkriterien
AK-1: Gegeben die Übersicht, wenn ich einen Suchbegriff eingebe, dann zeigt
  die Liste nur Werkstoffe, deren Werkstoffnummer, Kurzname oder
  Vergleichsbezeichnung den Begriff als Teilzeichenfolge enthält.
AK-2: Gegeben die Suche, wenn ich Groß-/Kleinschreibung, Leerzeichen, Punkte
  oder Bindestriche anders schreibe (z. B. 14301 statt 1.4301, x5crni1810
  statt X5CrNi18-10), dann liefert die Suche dieselben Treffer wie die
  genormte Schreibweise; diese vier Unterschiede werden beim Vergleich
  ignoriert.
AK-3: Gegeben die Übersicht, wenn ich eine Werkstoffgruppe als Filter wähle,
  dann zeigt die Liste nur Werkstoffe dieser Gruppe.
AK-4: Gegeben die Übersicht, wenn ich ein Legierungselement als Filter wähle,
  dann zeigt die Liste nur Werkstoffe, bei denen dieses Element in der
  Elementtabelle des Katalogs aufgeführt ist.
AK-5: Gegeben Suche und Filter sind gesetzt, wenn die Liste aktualisiert
  wird, dann zeigt sie nur Werkstoffe, die alle gesetzten Bedingungen
  erfüllen (UND-Verknüpfung).
AK-6: Gegeben kein Werkstoff passt, wenn die Liste aktualisiert wird, dann
  sehe ich den Hinweis „Keine Treffer“ und eine Schaltfläche, die Suche und
  Filter mit einer Aktion zurücksetzt; danach erscheint die vollständige
  Liste.
AK-7: Gegeben Suche oder Filter ändern die Trefferliste, wenn die Liste
  aktualisiert ist, dann enthält eine Live-Region (aria-live) die Anzahl der
  Treffer, die VoiceOver ansagt (auch bei 0 Treffern).
AK-8: Gegeben das Suchfeld ist leer oder enthält nur Leerzeichen, wenn ich
  die Übersicht ansehe, dann wird nicht nach dem Suchbegriff eingeschränkt.
AK-9: Gegeben Suche oder Filter sind gesetzt, wenn ich das Suchfeld leere
  bzw. die Filter einzeln zurücknehme, dann wird die Liste entsprechend
  wieder erweitert.
AK-10: Gegeben die Übersicht, wenn ich Suchfeld und Filter bediene, dann
  aktualisiert sich die Liste ohne Seitenwechsel, die Bedienelemente sind
  mindestens 44 × 44 CSS-Pixel groß und haben sichtbare Beschriftungen
  (WCAG 2.2 AA).
AK-11: Gegeben die Filterauswahl für Werkstoffgruppe und Legierungselement,
  dann bietet sie nur Werte an, die im Katalog vorkommen, und zeigt sie in
  der gewählten Sprache (US-004).

Hinweise
- Abhängigkeit: US-002 baut auf der Liste aus US-001 auf.
- Entscheidung PO (2026-12-09): Suche über Werkstoffnummer, Kurzname und
  Vergleichsbezeichnungen; ignoriert werden Groß-/Kleinschreibung,
  Leerzeichen, Punkte und Bindestriche. Elementfilter: ein Element,
  „enthält“. Mindestgehalt und Mehrfachauswahl sind spätere Erweiterungen.
  Alle ergänzten AK sind bestätigt.
```

## Beobachtungen fürs Buch

- **Kein eigenes Briefing nötig:** Die Vision war das Briefing. Das Team hat daraus selbst zwei Features und vier Stories mit Akzeptanzkriterien abgeleitet – Klaus musste keine Story schreiben, nur entscheiden.
- **Die Anforderungsanalyse arbeitet wie eine kritische Kollegin:** Sie macht jedes AK testbar (Wenn-Dann), teilt AK, die getrennt geprüft werden müssen, ersetzt „in Sekunden“ durch eine Messgröße und findet Randfälle, an die niemand gedacht hatte (leerer Katalog, „undefined“ in leeren Feldern, Zurück-Schaltfläche, weil die Homescreen-App keine Browser-Leiste hat).
- **Die Grenze „keine fachlichen Annahmen“ wird ausdrücklich gezogen** – im Auftrag des Supervisors („Triff KEINE fachlichen Annahmen“) und im Bericht des Analysten („als Formulierung entschieden, nicht als Fachregel. Bitte kurz prüfen“).
- **Der Supervisor korrigiert sich selbst:** Er hatte ergänzte AK ohne Rückfrage als bestätigt übernehmen lassen und legt das unaufgefordert offen („Das ist eine fachliche Entscheidung, die bei dir liegt“). Starkes Beispiel für Kernthese 4 und für Kapitel 12/15 (Vertrauen, Transparenz).
- **Fachwissen des Teams zeigt sich:** Es kennt den Unterschied zwischen Stahl-Werkstoffnummern (1.4301) und Aluminium-Bezeichnungen (EN AW-6082), die normübliche Gehaltsschreibweise und Vergleichsbezeichnungen wie AISI 304 – und fragt trotzdem, statt zu entscheiden.
- **Die Vorlage-NFRs passten nicht** (API-Antwortzeiten, Löschung auf Anfrage) – das Team erkennt das selbst und ersetzt sie durch messbare, zum Produkt passende NFRs (Ladezeit über 4G, Tippziele für Handschuhe).
- **Tempo:** Vision → Stories-Entwurf ca. 1 Minute; Anforderungsprüfung ca. 2 ¾ Minuten; Klaus' Antwortzeit insgesamt ca. 2 ½ Minuten für 7 Entscheidungen; vom ersten Story-Entwurf bis „geprüft“ ca. 7 Minuten.
- **Antwortverhalten des PO:** 7 von 7 Empfehlungen angenommen – Klaus vertraut den begründeten Empfehlungen, wo sie fachlich passen (vgl. Playbook-Regel 4).
- **Kein Pull Request bisher**; alles auf dem Arbeitsbranch. Als Nächstes: Architekt → Freigabe 1 (inkl. Hosting-Frage).

## Abweichungen vom Buchplan (beispiel/steckbrief.md)

- **Suche:** Steckbrief nennt „Werkstoffnummer und Kurzname“. Real durchsucht die Suche zusätzlich **Vergleichsbezeichnungen** (z. B. AISI 304) und ignoriert Bindestriche – Steckbrief und Teil 1 (Kap. 1, 3, 6) ggf. angleichen.
- **Neu, im Steckbrief noch nicht enthalten:** Filter nach Werkstoffgruppe und nach Legierungselement („enthält“), Sortierung nach Gruppe, dann Nummer; französische Texte ohne sichtbaren Beta-Hinweis; automatische Sprachwahl für alle fr-Varianten.
- **Kapitel 9 laut Gliederung** sieht `/story` mit eigenem Briefing vor. Real hat das Team die Stories ohne `/story`-Befehl direkt aus der Vision abgeleitet; ob `/story` intern genutzt wurde, ist im Verlauf nicht erkennbar. Im Kapitel ehrlich so darstellen.
- **Konstruierte Rückfrage in Kapitel 3** (mehrere Bezeichnungen) kann durch die echte Rückfrage „Was durchsucht die Suche?“ oder „Sortierung“ ersetzt werden.
