# A11 Checkliste Abnahme mit Handtest-Protokoll


**Wofür:** Die Prüfungen, die kein automatischer Test leisten kann.
**Wann:** Wenn das Team eine Story oder ein Release als „fertig“ meldet und dir eine Vorschau bereitstellt.
**Erklärt in:** Kapitel 12.

Tests, Review und Prüfkette laufen automatisch. Fünf Prüfungen bleiben beim Menschen.

| Prüfung | Warum nicht automatisch | Wie | Erledigt |
|---|---|---|---|
| Fachliche Richtigkeit | Tests prüfen nur, was als Kriterium formuliert ist | Stichprobe mit echten Fällen aus deinem Alltag | ☐ |
| Sprache und Begriffe | Übersetzungen sind abgeleitet, die Ausgangssprache ist die Quelle | Muttersprachliche Prüfung; bis dahin als Beta kennzeichnen | ☐ |
| Rechtstexte, Lizenzen, Datenrechte | Die Haftung liegt beim Menschen | Mit einer Fachperson klären | ☐ |
| Bedienbarkeit am echten Gerät | Barrierefreiheit wird geprüft, Verständlichkeit nicht; das Team hat dein Gerät nicht | Handtest auf dem Zielgerät (Protokoll unten) | ☐ |
| Kennzahlen und Erfolg | Schwellen müssen fachlich sinnvoll sein | Abschlussbericht mit den Zielen aus Vision und Steckbrief vergleichen | ☐ |

**Stichprobe mit echten Fällen**

| Nr. | Fall aus dem Alltag | Erwartet | In der Anwendung | Passt? |
|---|---|---|---|---|
| 1 | … | … | … | ☐ |
| 2 | … | … | … | ☐ |
| 3 | … | … | … | ☐ |

Zehn Fälle reichen meist. Nimm bewusst auch ungewöhnliche: lange Namen, Sonderzeichen, seltene Einträge, die zweite Sprache.

**Handtest-Protokoll**

```text
Handtest – Stand <Commit oder Version>   Datum: ……   Gerät: ……
Vorschau-Adresse: ……
Vorbereitung: Website-Daten im Browser gelöscht ☐

Prüfpunkte (vom Team vorgeschlagen, von mir ergänzt):
1. ……………………………………  ☐ ok  ☐ Fehler: ……
2. ……………………………………  ☐ ok  ☐ Fehler: ……
3. ……………………………………  ☐ ok  ☐ Fehler: ……
4. ……………………………………  ☐ ok  ☐ Fehler: ……

Zusätzlich: große Schrift (Bedienungshilfen) ☐   zweite Sprache ☐
            Zurück-Navigation ☐   Querformat ☐   mit Handschuhen ☐

Ergebnis an das Team: „Handtest ist ok“ / „Fehler: …“
```

> **Tipp:** Bitte das Team, dir zu jeder Vorschau eine kurze Anleitung mit vier bis sechs Prüfpunkten zu schicken. Es weiß am besten, was sich geändert hat. Du weißt am besten, was im Alltag zählt.

**Testen für eine Umgebung, die das Team nicht hat**

Dein KI-Team arbeitet in der Cloud. Ein Smartphone, einen bestimmten Browser oder dein Betriebssystem hat es dort meist nicht. Es prüft mit Nachbildungen. Frag deshalb:

- ☐ Auf welchen Browsern und Geräten testet ihr automatisch, und läuft das schon vor jedem Push?
- ☐ Ab wann gibt es eine Vorschau, die ich auf meinem Gerät öffnen kann?
- ☐ Was kann nur ich prüfen? Das kommt auf meine Handtest-Liste.
