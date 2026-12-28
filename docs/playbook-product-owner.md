# Playbook: Product Owner im KI-Softwareteam

Diese Datei ist maßgeblich. Eine Lesefassung zum Teilen kann davon abgeleitet werden; Änderungen erfolgen zuerst hier.

Der PO liefert dem KI-Team drei Dinge, die es selbst nicht hat: **Ziel, Entscheidungen und Freigaben**. Alles andere erarbeiten die Agenten. Dieses Playbook bündelt die Erfahrungen aus dem ersten Projekt mit dieser Vorlage (60+ Stories, drei Sprachfassungen, ML-Engine-Planung). Es nützt beiden Seiten: Der PO verbringt weniger Zeit mit Nacharbeit, die Agenten raten weniger und liefern im ersten Anlauf das Richtige.

## Kurzfassung: zehn Regeln

1. **Ziel und Nutzen vor Lösung.** Schreib, *wer* *was* *wozu* braucht. Das Wie schlägt das Team vor.
2. **Ein Briefing, ein Thema.** Kurze Sätze reichen, z. B. „Zeige ohne Netz ausdrücklich ‚Offline‘ an“.
3. **Rückfragen sind Arbeit, kein Störfaktor.** Jede beantwortete Frage verhindert eine stillschweigende Annahme im Code.
4. **Empfehlungen nutzen.** Die Option mit „(Empfohlen)“ ist begründet; weiche ab, wenn du fachlich mehr weißt.
5. **Freigabe 1 ist die billigste Korrekturstelle.** Ein falscher Plan kostet Minuten, falscher Code Stunden.
6. **Große Stories teilen lassen.** Größe L wird zu mehreren lieferbaren Stories (Gerüst → Kernfunktion → Auswertung).
7. **Release-Schnitt selbst entscheiden.** Was rein soll, was ausdrücklich nicht, welche Einschränkungen dokumentiert werden.
8. **Fachliche Prüfung bleibt menschlich.** Übersetzungen, Grenzwerte, Rechtstexte prüft ein Mensch; bis dahin gelten sie als Beta.
9. **Alles Wichtige gehört in eine Datei.** Was nur im Chat steht, geht beim nächsten Kontextwechsel verloren.
10. **Nie selbst mergen lassen.** Der Merge des Pull Requests ist deine Freigabe 2.

## Rollen: wer entscheidet was

Der PO entscheidet über das *Was* und das *Ob*. Der Supervisor steuert das *Wie* und den Ablauf, die Agenten liefern.

| Rolle | Entscheidet | Liefert | Braucht vom PO |
|---|---|---|---|
| Product Owner | Ziel, Priorität, fachliche Regeln, Release-Umfang, Freigabe 1 und 2 | Briefings, Antworten, Abnahme | – |
| Supervisor (Hauptsitzung) | Reihenfolge, Delegation, Parallelisierung | Fortschritt, Fragen, Abschlussbericht | klare Antworten, rechtzeitige Freigaben |
| `requirements-analyst` | ob eine Story prüfbar ist | geprüfte Stories mit AK, Teilungsvorschläge | Grenzwerte, Begriffe, Ausnahmen |
| `architect` | Technik im Rahmen von NFR und Tech-Radar | Plan, ADR, Prüfkette | Freigabe 1, Abwägung bei Zielkonflikten |
| Entwickler-Agenten | Umsetzungsdetails | Code mit Tests | – (arbeiten nur nach Plan) |
| `tester`, `reviewer` | ob Abnahme und Review bestanden sind | Ergebnis je AK, Befunde | Entscheidung bei Befunden ohne eindeutige Lösung |
| `tech-writer`, `release-manager` | Form von Doku und Release Notes | Anleitung, Changelog, PR | Release-Umfang, bekannte Einschränkungen |

Für alle gilt: Kein Agent trifft eine fachliche Annahme stillschweigend. Fehlt eine Information, kommt eine Frage zurück.

## Briefings schreiben

Ein Briefing ist die Eingabe für `/story`. Es darf kurz sein, muss aber die fachliche Absicht tragen. Der Analyst macht daraus Akzeptanzkriterien und fragt nach, was fehlt.

**Vorlage**

```text
Ziel:        <Wer> soll <was> können, damit <Nutzen>.
Anlass:      <Beobachtung, Kundenwunsch, Kennzahl – mit Zahl, wenn vorhanden>
Muss:        <fachliche Regeln, die nicht verhandelbar sind>
Darf nicht:  <Grenzen: Daten, Sicherheit, Recht, bestehendes Verhalten>
Erfolg:      <woran du merkst, dass es funktioniert – messbar>
Offen:       <was du selbst noch nicht weißt>
```

**Was gut funktioniert**

- **Hintergrund mit Zahlen.** „Die Suche findet 3 von 20 Werkstoffnummern nicht, weil Punkt und Leerzeichen anders gesetzt sind“ führt zu besseren Fragen als „die Suche soll besser werden“.
- **Grenzen ausdrücklich nennen.** „Keine Konten, keine Tracker“, „Katalogdaten werden nie übersetzt“. Was als Regel genannt ist, wird als Test abgesichert.
- **Nachschärfen in einem Satz.** Ein zweites Kurz-Briefing („Zeige ohne Netz ausdrücklich ‚Offline‘ an“) ändert eine bestehende Story; es braucht keine neue.
- **„Offen“ ehrlich füllen.** Das Team stellt dann gezielte Fragen, statt zu raten.

**Was Nacharbeit erzeugt**

- Lösungen statt Ziele („Baue einen Button oben rechts“) – das Team optimiert dann den Button, nicht den Nutzen.
- Mehrere Themen in einem Briefing – sie landen in einer Story, die später geteilt werden muss.
- Begriffe ohne Definition – ein Glossareintrag in `docs/` spart wiederholte Rückfragen.

## Rückfragen und Entscheidungen

Rückfragen kommen gebündelt (höchstens vier auf einmal) mit Antwortoptionen. Eine Option ist meist als „(Empfohlen)“ markiert und begründet.

- **Antworte kurz und eindeutig.** Eine Auswahl oder ein Satz genügt. Die Antwort wird mit Datum in die Story übernommen.
- **Weiche bewusst ab.** Wenn du anders entscheidest als empfohlen, nenne den fachlichen Grund in einem Halbsatz – er wird dokumentiert und hilft späteren Entscheidungen.
- **„Später“ ist eine gültige Antwort.** „Nein, ich komme darauf zurück“ wird als offen vermerkt; es wird nichts eingeplant.
- **Zusätzliche AK annehmen oder streichen.** Der Analyst schlägt oft fehlende Fälle vor (Fehlerfälle, Grenzwerte, Rechte). Übernimm, was fachlich zählt; streiche, was nicht.
- **Entscheidungen leben in Dateien.** Story-Hinweise, ADR, `CLAUDE.md`. Ein Agent der nächsten Woche kennt dieses Gespräch nicht.

## Freigaben 1 und 2

Du gibst an zwei Stellen frei: vor dem Code (Architektur und Plan) und vor dem Release (Merge des Pull Requests). Alles dazwischen läuft automatisch mit Tests, Review und Qualitäts-Gates.

**Freigabe 1 – Architektur und Plan** (vor jedem Code)

Der Supervisor zeigt Lösungsansatz, neue ADRs, Aufgabenliste und neue Abhängigkeiten. Prüfe:

- [ ] Löst der Ansatz das Ziel der Story, nicht nur die AK-Buchstaben?
- [ ] Sind neue Abhängigkeiten begründet (Lizenz, Pflege, Kosten)?
- [ ] Ist eine Aufgabe größer als L? Dann Teilung verlangen.
- [ ] Laufen Aufgaben parallel, die dieselben Dateien ändern? Dann nacheinander planen lassen.
- [ ] Gibt es Wartepunkte, die nur du lösen kannst (Zugang, Gerät, externer Prüfer)? Früh klären.

**Freigabe 2 – Release** (Merge des Pull Requests)

- [ ] Alle Stories im Umfang auf `fertig`, Testergebnis je AK im Abschlussbericht.
- [ ] Bekannte Einschränkungen stehen in den Release Notes, nicht nur im Chat.
- [ ] Nichts drin, was ausdrücklich ausgeschlossen war.
- [ ] Actions aktualisieren: gepinnte Versionen in `.github/workflows/` auf neue Sicherheitsstände prüfen und bei Bedarf die SHA erneuern (Vorgehen: README, Abschnitt „Actions aktualisieren“); Stufe 28 grün. Der `release-manager` führt den Punkt aus.
- [ ] Erst dann mergen. Das Team merged nie selbst und pusht nie mit `--force`.

## Planung, Wellen und Release-Schnitt

- **Wellen statt Einzelstories.** Fachlich zusammenhängende Stories laufen als Welle (z. B. „Welle 11: Englisch“). Die Reihenfolge steht in `docs/plan/ROADMAP.md`.
- **Abhängigkeiten zuerst.** Gerüst-Stories (Schnittstelle, Datenmodell) vor Funktions-Stories. Das ermöglicht Parallelarbeit danach.
- **Release-Umfang ausdrücklich festlegen.** Zum Beispiel: „Ein Release für US-039 bis US-059; US-038 ist schon geliefert und bleibt draußen.“
- **Bekannte Einschränkungen akzeptieren statt blockieren.** Wenn etwas bewusst offen bleibt (z. B. noch nicht menschlich geprüfte Übersetzungen), entscheide: Warnung im Release Notes oder Blocker.
- **Neue Ideen nicht in laufende Wellen schieben.** Story anlegen, prüfen lassen, in eine spätere Welle einplanen („Plane US-060 nach dem Sprach-Release ein“).

## Abnahme: was der PO selbst prüft

Tests, Review und Qualitäts-Gates laufen automatisch. Fünf Prüfungen können sie nicht leisten; die bleiben bei dir.

| Prüfung | Warum nicht automatisch | Wie |
|---|---|---|
| Fachliche Plausibilität der Ergebnisse | Tests prüfen nur, was als AK formuliert ist | Stichproben mit echten Fällen aus deinem Alltag |
| Sprache und Begriffe | Übersetzungen sind abgeleitet, Deutsch ist die Quelle | Muttersprachliche Prüfer eintragen; bis dahin Beta |
| Rechtstexte, Lizenzen, Datenrechte | Haftung liegt beim Menschen | Vor dem ersten Release mit Fachperson klären |
| Bedienbarkeit | Barrierefreiheit wird geprüft, Verständlichkeit nicht | Anwendung einmal selbst durchklicken |
| Kennzahlen gegen die Baseline | Schwellen müssen fachlich sinnvoll sein | Abschlussbericht mit NFR-Zielen vergleichen |

## Typische Stolperfallen und Gegenmittel

Diese acht Stellen kosteten in einem früheren Projekt wiederholt Zeit, obwohl der Code selbst in Ordnung war.

| Stolperfalle | Folge | Gegenmittel |
|---|---|---|
| Entscheidung nur im Chat | nächste Sitzung weiß nichts davon | „Halte das in der Story / im ADR fest“ |
| Story zu groß | lange Umsetzung, schwer testbar, Konflikte beim Zusammenführen | Teilung verlangen, AK lückenlos verteilen |
| Fachannahme nicht ausgesprochen | Team rät, Ergebnis passt nicht | Regel ins Briefing („Muss“, „Darf nicht“) |
| Freigabe 1 durchgewunken | Umbau nach dem Code | Checkliste oben nutzen, im Zweifel „Ändern“ |
| Prüf- oder Testdaten im Training | geschönte Kennzahlen | Prüfmenge ausdrücklich ausschließen |
| Wartepunkte außerhalb der Cloud (Mac, Gerät, Zugang) | Welle steht still | früh nennen; Alternative in der Cloud prüfen lassen |
| Viele kleine „kurz noch“-Änderungen | Prozess wird umgangen, Tests fehlen | auch Kleines über `/story` und `/deliver` |
| Secrets im Chat oder Repo | Sicherheitsvorfall | nur `.env`, Beispielwerte in `.env.example` |

## Spickzettel

Diese Formulierungen decken den Alltag ab; freie Sprache funktioniert genauso.

| Du willst … | Sag oder tippe |
|---|---|
| eine neue Anforderung | `/story <Briefing>` |
| eine Story umsetzen | `/deliver US-012` (mehrere: `/deliver US-012 US-013`) |
| ein Release bündeln | `/release` |
| eine Story nachschärfen | „Ändere US-012: …“ |
| eine Story später einplanen | „Plane US-012 nach Welle 3 ein“ |
| den Stand sehen | „Wo stehen wir?“ |
| eine Erklärung ohne Änderung | „Wie funktioniert …? Nichts ändern.“ |
| eine Empfehlung | „Was empfiehlst du und warum?“ |
| eine Regel dauerhaft machen | „Nimm das in CLAUDE.md auf“ |
| nichts einplanen | „Nein, ich komme darauf zurück“ |

**Vom Smartphone:** Briefings funktionieren als Nachricht in einer Cloud-Session oder als GitHub-Issue mit Label `briefing`. Ergebnis ist immer ein Branch mit Pull Request; die Freigaben bleiben bei dir.
