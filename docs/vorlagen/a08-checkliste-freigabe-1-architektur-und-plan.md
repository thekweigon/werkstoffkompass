# A8 Checkliste Freigabe 1: Architektur und Plan


**Wofür:** Den Plan des Teams prüfen, bevor die erste Zeile Code entsteht. Freigabe 1 ist die billigste Stelle für Korrekturen: Ein falscher Plan kostet Minuten, falscher Code Stunden.
**Wann:** Wenn das Team dir Lösungsansatz, Architekturentscheidungen (ADR), Aufgabenliste und neue Abhängigkeiten zeigt.
**Erklärt in:** Kapitel 10.

Du brauchst dafür kein Technikwissen. Du stellst Fragen und achtest darauf, ob die Antworten zu deiner Vision passen.

**Teil 1: Passt der Plan zum Ziel?**

- ☐ Ich verstehe in eigenen Worten, wie das Team die Stories lösen will.
- ☐ Der Ansatz löst das Ziel der Story, nicht nur den Wortlaut der Akzeptanzkriterien.
- ☐ Nichts im Plan widerspricht den Nicht-Zielen der Vision (z. B. kein Server, keine Konten, wenn die ausgeschlossen sind).
- ☐ Spätere Erweiterungen aus der Vision werden nicht verbaut. Ich habe gefragt: „Wie kommen wir später zu …?“

**Teil 2: Was wird entschieden, und was bindet es?**

- ☐ Zu jeder wichtigen Technikentscheidung gibt es eine ADR mit Optionen, Vor- und Nachteilen und einer Empfehlung.
- ☐ Ich habe zu jeder ADR die Frage gestellt: „Was kostet das, und wie kommen wir wieder heraus, wenn es nicht passt?“
- ☐ Neue Abhängigkeiten (Bibliotheken, Dienste) sind begründet: Lizenz, Pflege, Kosten.
- ☐ Laufende Kosten (Hosting, Dienste) sind genannt oder ausdrücklich null.

**Teil 3: Ist der Plan machbar?**

- ☐ Keine Aufgabe ist größer als „L“. Sonst verlange ich eine Teilung.
- ☐ Aufgaben, die dieselben Dateien ändern, laufen nacheinander, nicht parallel.
- ☐ Ich weiß, wie geprüft wird: welche Tests, welche Prüfkette, auf welchen Browsern oder Geräten.
- ☐ Wartepunkte, die nur ich lösen kann, sind genannt: Zugänge, Daten, Gerätetests, externe Prüfungen, Konten bei Anbietern.

**Teil 4: Bewusst offen lassen**

- ☐ Was noch nicht entschieden werden muss, ist als „offen bis …“ vermerkt, mit einem spätesten Zeitpunkt.
- ☐ Beispiel Hosting: Muss nicht vor dem Bau feststehen, aber spätestens vor der ersten Vorschau, damit früh auf echten Geräten getestet werden kann.

**Deine Antwort**

| Ergebnis | Wann | So sagst du es |
|---|---|---|
| Freigeben | Alle Punkte erfüllt oder bewusst offen | „Freigabe 1 erteilt. Halte die Entscheidungen mit Datum in den ADRs fest.“ |
| Ändern | Ein Punkt widerspricht der Vision, eine Aufgabe ist zu groß, eine Abhängigkeit ist nicht begründet | „Ändern: … Bitte überarbeite den Plan und zeig ihn mir noch einmal.“ |
| Erklären lassen | Du verstehst einen Punkt nicht | „Erklär mir ADR … in drei Sätzen, ohne Fachbegriffe. Nichts ändern.“ |

> **Achtung:** Freigabe 1 durchzuwinken, ist eine der teuersten Stolperfallen. Was du hier übersiehst, baut das Team gründlich und richtig. Hinterher wieder umzubauen, kostet ein Vielfaches.
