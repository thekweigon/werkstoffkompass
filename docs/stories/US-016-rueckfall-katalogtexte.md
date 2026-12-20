---
id: US-016
titel: Einheitlicher Rückfall bei fehlenden Katalogtexten
feature: F-05
prioritaet: soll
status: in-arbeit
nfr: [NFR-03, NFR-09]
---

# US-016: Einheitlicher Rückfall bei fehlenden Katalogtexten

**Als** Facharbeiter **möchte ich**, dass ein fehlender Gruppen- oder Elementname nie als technischer Schlüssel erscheint, **damit** ich auch bei einem neuen Katalog, dessen Texte noch nicht übersetzt sind, lesbare Angaben sehe.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** der Name einer Werkstoffgruppe fehlt in der gewählten Sprache, aber nicht in Deutsch, **wenn** die Gruppe angezeigt wird (Übersicht, Detail, Filter), **dann** erscheint der deutsche Name.
- **AK-2:** **Gegeben** der Name einer Werkstoffgruppe fehlt in der gewählten Sprache und in Deutsch, **wenn** die Gruppe angezeigt wird, **dann** erscheint die Gruppen-Kennung des Katalogs (z. B. `steel`), nie ein Schlüssel wie `group.steel`.
- **AK-3:** **Gegeben** der Name eines Legierungselements fehlt in der gewählten Sprache, aber nicht in Deutsch, **wenn** das Element angezeigt wird (Elementtabelle, Elementfilter), **dann** erscheint der deutsche Name.
- **AK-4:** **Gegeben** der Name eines Legierungselements fehlt in beiden Sprachen, **wenn** das Element angezeigt wird, **dann** erscheint das Elementsymbol (z. B. `Xx`), nie ein Schlüssel wie `element.Xx`.
- **AK-5:** **Gegeben** ein Katalog mit einer unbekannten Gruppe und einem unbekannten Element (Fixture), **wenn** ich Übersicht, Filterauswahl und Detailansicht in beiden Sprachen durchgehe, **dann** erscheint an keiner Stelle ein technischer Schlüssel (`group.`, `element.`, `undefined`) (Test über alle Ansichten).
- **AK-6:** **Gegeben** ein deutscher Rückfalltext in der französischen Ansicht, **wenn** er angezeigt wird, **dann** ist das umgebende Element mit `lang="de"` gekennzeichnet, damit VoiceOver ihn deutsch liest (WCAG 3.1.2).
- **AK-7:** **Gegeben** die Filterauswahl, **wenn** Rückfalltexte enthalten sind, **dann** bleibt die Auswahl sortiert und bedienbar (US-002 AK-11).
- **AK-8:** **Gegeben** ein Katalogtext fehlt in der französischen Übersetzung, **wenn** `scripts/check.sh` läuft, **dann** schlägt die Prüfung weiterhin mit Angabe des Schlüssels fehl (US-004 AK-6); der Rückfall ändert die Prüfkette nicht.

## Hinweise / offene Fragen
- INVEST: Größe S; unabhängig lieferbar; relevant, sobald der Katalog nicht mehr gemeinsam mit der App ausgeliefert wird (F-03: gespeicherter Stand, später Server).
- Entscheidung PO (2026-12-09): Reihenfolge des Rückfalls „gewählte Sprache, dann Deutsch (Quelle), dann Kennung bzw. Symbol“; konsistent mit ADR-0003. Die ergänzten Randfall-AK (AK-6, AK-7) sind bestätigt.
- Gilt nur für Katalogtexte (`group.<id>`, `element.<symbol>`); fehlende Oberflächentexte bleiben Fehler im Test (ADR-0003).
- Arbeitsweise (Lehre Release 1): Vorschau mit Test-Katalog (nur Branch-Vorschau), Handtest in Französisch inklusive VoiceOver-Aussprache des Rückfalltextes.
