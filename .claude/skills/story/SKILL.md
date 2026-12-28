---
name: story
description: Legt eine neue User Story aus einer kurzen Beschreibung an und lässt sie vom requirements-analyst prüfen. Aufruf /story <Beschreibung>.
argument-hint: <kurze Beschreibung der Anforderung>
---
Lege eine neue User Story an für: $ARGUMENTS

1. Ermittle die nächste freie ID (höchste `docs/stories/US-*.md` + 1, dreistellig: US-001).
2. Erstelle `docs/stories/US-xxx-<kurzname>.md` aus `docs/stories/_vorlage.md`: Rolle/Funktion/Nutzen formulieren, erste Akzeptanzkriterien im Format Gegeben/Wenn/Dann, Status `neu`. Passendes Feature in `docs/features/` verknüpfen oder anlegen.
3. Lass den Agenten `requirements-analyst` die Story prüfen.
4. Zeige dem Menschen die Story kompakt und stelle die offenen Fragen des Analysten mit AskUserQuestion (höchstens 4 auf einmal). Arbeite die Antworten ein und setze den Status auf `geprueft`.
