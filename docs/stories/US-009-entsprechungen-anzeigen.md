---
id: US-009
titel: Entsprechungen in anderen Normen anzeigen
feature: F-04
prioritaet: soll
status: in-arbeit
nfr: [NFR-03, NFR-07, NFR-08, NFR-09, NFR-12]
---

# US-009: Entsprechungen in anderen Normen anzeigen

**Als** Facharbeiter **möchte ich** in der Detailansicht sehen, wie ein Werkstoff in anderen Normsystemen bezeichnet wird und welche weiteren Werkstoffe des Katalogs dieselbe Bezeichnung tragen, **damit** ich einen Werkstoff aus einer anderen Norm einordnen und einen passenden Werkstoff finden kann.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** ein Werkstoff mit Vergleichsbezeichnungen, **wenn** die Detailansicht erscheint, **dann** zeigt ein eigener Abschnitt „Entsprechungen in anderen Normen“ die Bezeichnungen nach Normsystem getrennt: je Eintrag der Name des Systems (z. B. AISI, UNS, AA) und die Bezeichnung (z. B. 304).
- **AK-2:** **Gegeben** der Abschnitt aus AK-1, **wenn** er angezeigt wird, **dann** enthält er den Hinweis, dass es sich um Näherungen zur Orientierung ohne Gewähr handelt und nicht um Gleichwertigkeitsaussagen.
- **AK-3:** **Gegeben** ein Katalogeintrag ohne Vergleichsbezeichnungen, **wenn** die Detailansicht erscheint, **dann** wird der Abschnitt samt Überschrift und Hinweis nicht angezeigt (US-003 AK-11).
- **AK-4:** **Gegeben** eine Bezeichnung des angezeigten Werkstoffs (gleiches Normsystem, gleiche Bezeichnung) kommt auch bei mindestens einem anderen Werkstoff des Katalogs vor, **wenn** die Detailansicht erscheint, **dann** nennt der Abschnitt diese weiteren Werkstoffe mit Werkstoffnummer und Kurzname als Verweise; ein Verweis öffnet die Detailansicht des anderen Werkstoffs, ist mindestens 44 × 44 CSS-Pixel groß, der angezeigte Werkstoff selbst fehlt in der Liste.
- **AK-5:** **Gegeben** keine weiteren Werkstoffe tragen dieselbe Bezeichnung, **wenn** die Detailansicht erscheint, **dann** erscheint keine leere Liste und keine Überschrift „Weitere Werkstoffe“.
- **AK-6:** **Gegeben** der Vergleich für AK-4, **wenn** Bezeichnungen verglichen werden, **dann** zählen gleiches Normsystem und gleiche Bezeichnung nach den Normalisierungsregeln der Suche (Groß-/Kleinschreibung, Leerzeichen, Punkte, Bindestriche werden ignoriert, US-002 AK-2); „304“ und „304L“ sind verschieden.
- **AK-7:** **Gegeben** mehrere Entsprechungen oder Verweise, **wenn** sie angezeigt werden, **dann** stehen die Normsysteme in der Reihenfolge des Katalogeintrags und die verwiesenen Werkstoffe in der Sortierung der Übersicht (US-001 AK-4).
- **AK-8:** **Gegeben** die Detailansicht, **wenn** sie mit VoiceOver bedient wird, **dann** ist der Abschnitt über eine Überschrift erreichbar, die Zuordnung „System – Bezeichnung“ wird zusammenhängend vorgelesen, und die Verweise sind als Links mit Werkstoffnummer und Kurzname beschriftet.
- **AK-9:** **Gegeben** eine gewählte Sprache, **wenn** die Detailansicht erscheint, **dann** sind Überschrift, Hinweis und Beschriftungen übersetzt, Systemnamen, Bezeichnungen, Werkstoffnummern und Kurznamen bleiben unübersetzt (US-004 AK-3); `scripts/check.sh` schlägt bei fehlenden französischen Texten fehl (US-004 AK-6).
- **AK-10:** **Gegeben** die Detailansicht auf einem iPhone-Viewport (320–430 px) bei Textgröße 200 %, **wenn** der Abschnitt angezeigt wird, **dann** gibt es kein horizontales Scrollen (US-001 AK-10).
- **AK-11:** **Gegeben** die App ist offline (F-03), **wenn** ich die Detailansicht öffne, **dann** erscheinen Abschnitt und Verweise unverändert (NFR-12).

- **AK-12:** **Gegeben** ein Katalog, in dem ein Werkstoff ein Normsystem außerhalb der Liste des Liefervertrags (AISI, UNS, AA) oder dieselbe Kombination aus System und Bezeichnung mehrfach führt, **wenn** die Prüfkette (Stufe 26) läuft, **dann** schlägt sie mit Angabe von Werkstoff und System fehl; der Demokatalog besteht weiterhin.

## Hinweise / offene Fragen
- Entscheidung PO (2026-12-09): Die ergänzten Randfall-AK (AK-5, AK-6, AK-12) sind bestätigt.
- INVEST: Größe M; baut auf US-003 auf, unabhängig von F-03; AK-4 bis AK-7 (Verweise) lassen sich bei Bedarf als eigene Story abtrennen.
- Widerspruch/Anpassung: Die heutige Darstellung als Kommaliste „AISI 304, UNS …“ in den Metadaten (US-003 AK-1) wird durch den Abschnitt ersetzt; US-003 AK-1 bleibt hinsichtlich der Angabe der Vergleichsbezeichnungen gültig, die zugehörigen Tests sind anzupassen. Die Beschriftung „Vergleichsbezeichnungen“ im Textkatalog kann entfallen oder umbenannt werden (siehe Wortlaut).
- Entscheidung PO (2026-12-09): Umfang „Normvergleich“ in Release 2: Entsprechungen je Normsystem (AK-1 bis AK-3), Verweise auf Werkstoffe mit gleicher Bezeichnung (AK-4 bis AK-7) und Filter „Normsystem“ (US-010). Der Nebeneinander-Vergleich (US-011) ist zurückgestellt.
- Entscheidung PO (2026-12-09): Wortlaut: Überschrift „Entsprechungen in anderen Normen“ mit Hinweis „Näherung ohne Gewähr, keine Gleichwertigkeitsaussage“ (vgl. `docs/data/katalog-quellen.md`). Werkstoffe mit gleicher Bezeichnung sind **keine** Aussage, dass sie austauschbar sind; sie werden nur als „weitere Werkstoffe mit derselben Bezeichnung“ genannt.
- Entscheidung PO (2026-12-09): Schema v1.0.0 bleibt; der Liefervertrag führt die Systemliste (AISI, UNS, AA). Die Datenregel (AK-12) wird mit dieser Story in Stufe 26 umgesetzt.
- Datenlage: Im Demokatalog trägt nur AISI 1045 zwei Werkstoffe, UNS kommt nur einmal vor (siehe F-04). Ohne Datenerweiterung ist die Funktion nur eingeschränkt sichtbar; Tests leiten ihre Erwartungen aus Fixtures ab (Testregeln), nicht aus dem heutigen Demokatalog.
- Keine Schemaänderung (Schema v1.0.0), siehe F-04, Abschnitt Katalogformat.
- Arbeitsweise (Lehre Release 1): Vorschau und iPhone-Handtest je Story: Detailansicht von AISI 1045 (zwei Verweise), eines Werkstoffs ohne Bezeichnung, Hell/Dunkel, Deutsch/Französisch, VoiceOver, 200 % Textgröße.
