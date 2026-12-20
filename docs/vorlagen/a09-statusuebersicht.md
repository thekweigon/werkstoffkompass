# A9 Statusübersicht (STATUS.md)


**Wofür:** Den Überblick über Features, Stories und deine offenen Entscheidungen behalten, ohne ein eigenes Projektmanagement-Werkzeug.
**Wann:** Ab der ersten Story. Das Team pflegt die Datei, du liest sie.
**Erklärt in:** Kapitel 11.

**Auftrag an das Team (einmalig)**

```text
Leg docs/plan/STATUS.md als Überblick für mich an und nimm die Regel
in die CLAUDE.md auf: Aktualisiere die Datei bei jedem Statuswechsel
einer Story und am Ende jedes Arbeitsschritts. Die Story-Dateien
bleiben die Quelle der Wahrheit; STATUS.md ist die Sicht darauf.
```

**Vorlage**

```markdown
# Projektstatus <Projektname>

Stand: <Datum> · <Release> · Branch <…> · Pull Request <…>

## F-01 <Feature>

| Story  | Titel | Status | AK gesamt | AK mit Test | Nächster Schritt |
|--------|-------|--------|-----------|-------------|------------------|
| US-001 | …     | …      | …         | …           | …                |

## Daten
- Herkunft, Lieferungen, Prüfungen und Freigaben mit Datum

## Offene Entscheidungen und Aufgaben des PO
- …

## Vor dem Release noch offen (Team)
- …

## Backlog (Hinweise, nicht blockierend)
- …
```

**Status einer Story, von links nach rechts:** Entwurf → geprüft → geplant → in Umsetzung → im Review → fertig → released.

**Drei Wege zum Überblick**

| Weg | Wann | So geht's |
|---|---|---|
| Fragen | jederzeit, kurz | „Wo stehen wir? Was brauchst du von mir?“ |
| Statusseite lesen | täglich, in deinem Zeitfenster | STATUS.md im Repository öffnen |
| Übersicht für andere | für Geschäftsführung oder Fachleute | „Fass den Stand für Thomas in fünf Sätzen zusammen, ohne Fachbegriffe.“ |

> **Tipp:** Bei langen Sitzungen reicht der Chat allein nicht als Arbeitsfläche. Halte STATUS.md und den offenen Pull Request neben dem Chat geöffnet. Entscheidungen und offene Punkte gehören in die Datei, nicht in den Chatverlauf.
