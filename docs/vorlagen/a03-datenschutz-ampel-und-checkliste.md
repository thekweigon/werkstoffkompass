# A3 Datenschutz-Ampel und Checkliste


**Wofür:** Eine einfache Regel, was in die KI darf, was nur nach Prüfung und was nie. Dazu die Schritte, die vor dem Start erledigt sein sollten.
**Wann:** Vor dem Einrichten der Fabrik. Die Ampel gehört danach dauerhaft in die `CLAUDE.md`.
**Erklärt in:** Kapitel 5 und im Exkurs „Lokale KI“.

**Die Ampel als Vorlage**

| Ampel | Was | Bei uns zum Beispiel |
|---|---|---|
| **Grün** – darf rein | Anforderungen, fachliche Regeln, Code, erfundene Testdaten, öffentliche Informationen | … |
| **Gelb** – nur nach Prüfung | Betriebs- und Geschäftsgeheimnisse, Kundendaten ohne Personenbezug, angeblich anonymisierte echte Daten, lizenzierte Daten | … |
| **Rot** – nie | Personaldaten, Gesundheitsdaten, Passwörter und Schlüssel, Kundendaten mit Personenbezug, Daten unter Geheimhaltung ohne Erlaubnis | … |

**Textbaustein für die `CLAUDE.md`**

```text
## Datenschutz-Ampel (Entscheidung PO, <Datum>)
- Grün (erlaubt): <Liste>
- Gelb (nur nach Rückfrage beim PO): <Liste>
- Rot (nie, auch nicht als Beispiel): <Liste>
- Tests und Beispiele verwenden nur erfundene Daten.
- Zugangsdaten nie im Chat und nie im Repository; Beispielwerte in .env.example.
- Ist unklar, in welche Zone etwas gehört: nachfragen, nicht annehmen.
```

**Checkliste: Ist dein Projekt datenschutzbereit?**

- ☐ Die Person, die bei uns für Datenschutz zuständig ist, weiß Bescheid.
- ☐ Wir nutzen einen Firmen-Tarif, kein Privat-Abo.
- ☐ Gewerbliche Bedingungen und Auftragsverarbeitungsvertrag liegen mit Datum vor.
- ☐ Die Ampel für unser Projekt steht in `CLAUDE.md`.
- ☐ Das Team testet nur mit erfundenen Daten.
- ☐ Zugangsdaten liegen nie im Chat oder im Repository.
- ☐ Alle Konten haben einen zweiten Faktor.
- ☐ Datenschutzregeln für die fertige Software stehen in Vision und Briefings.
- ☐ Der Betriebsrat ist eingebunden, falls es einen gibt.

**Zusatzfragen: Lokale KI ja oder nein?**

- ☐ Ich weiß, welche Daten das Haus nicht verlassen dürfen, und warum.
- ☐ Ich habe geprüft, ob es reicht, diese Daten aus der Cloud herauszuhalten.
- ☐ Ich kenne das Modell, das ich bräuchte, und seinen Speicherbedarf.
- ☐ Ich habe die Lizenz des Modells geprüft.
- ☐ Es gibt jemanden, der einen lokalen Rechner betreut.
- ☐ Ich habe die Qualität mit einer echten Aufgabe ausprobiert.
