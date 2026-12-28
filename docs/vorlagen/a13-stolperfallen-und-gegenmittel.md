# A13 Stolperfallen und Gegenmittel


**Wofür:** Typische Fehler früh erkennen.
**Wann:** Zum Nachschlagen, wenn es hakt. Und einmal vor jedem Release.
**Erklärt in:** Kapitel 15.

| Stolperfalle | Folge | Gegenmittel |
|---|---|---|
| Entscheidung nur im Chat | Die nächste Sitzung weiß nichts davon | „Halte das in der Story, im ADR oder in der CLAUDE.md fest.“ |
| Absprache vergessen (z. B. Sprache, Anrede) | Unsicherheit, ob auch Anforderungen vergessen werden | Absprachen in die Hausordnung; Anforderungen mit Tests je Kriterium absichern |
| Story zu groß | Lange Umsetzung, schwer testbar | Teilung verlangen |
| Fachannahme nicht ausgesprochen | Team rät, Ergebnis passt nicht | Regel ins Briefing („Muss“, „Darf nicht“) |
| Freigabe 1 durchgewunken | Umbau nach dem Code | Checkliste A8, im Zweifel „Ändern“ |
| Lieferung ohne Übergabe | Ergebnis liegt herum, niemand weiß davon | Übergabe im Liefervertrag festlegen (A10) |
| Fertig wird nicht gemeldet | Du wartest, obwohl alles bereit ist | Regel: „Melde fertige Zustände von dir aus.“ |
| Wartepunkte außerhalb der Cloud (Gerät, Konto, Zugang) | Arbeit steht still | Früh nennen; Vorschau und Handtest einplanen |
| Viele kleine „kurz noch“-Änderungen | Prozess wird umgangen, Tests fehlen | Auch Kleines über `/story` und `/deliver` |
| Zugangsdaten im Chat oder im Repository | Sicherheitsvorfall | Nur in der lokalen Datei; Beispielwerte in `.env.example` |
| Keine festen Zeiten | Deine Rolle wird zur Daueraufgabe | Zeitfenster in der Rollen-Notiz (A1) |
