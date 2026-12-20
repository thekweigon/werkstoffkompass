---
id: US-010
titel: Nach Normsystem filtern
feature: F-04
prioritaet: soll
status: in-arbeit
nfr: [NFR-03, NFR-06, NFR-07, NFR-09]
---

# US-010: Nach Normsystem filtern

**Als** Facharbeiter **möchte ich** die Übersicht auf Werkstoffe mit einer Bezeichnung in einem bestimmten Normsystem (z. B. AISI) einschränken, **damit** ich nur Werkstoffe sehe, für die ich eine Entsprechung in dem System kenne, das ich gerade brauche.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** die Übersicht, **wenn** ich ein Normsystem als Filter wähle, **dann** zeigt die Liste nur Werkstoffe, die mindestens eine Vergleichsbezeichnung in diesem System haben.
- **AK-2:** **Gegeben** die Filterauswahl „Normsystem“, **dann** bietet sie nur Systeme an, die im Katalog vorkommen, in alphabetischer Reihenfolge, und zeigt die Systemnamen unübersetzt.
- **AK-3:** **Gegeben** Suche, Gruppenfilter, Elementfilter und Normsystem sind gesetzt, **wenn** die Liste aktualisiert wird, **dann** zeigt sie nur Werkstoffe, die alle Bedingungen erfüllen (UND, US-002 AK-5).
- **AK-4:** **Gegeben** ein Normsystem ist gewählt, **wenn** ich einen Werkstoff öffne und zurücknavigiere oder die Adresse neu öffne, **dann** sind Filter, Suche und Scrollposition erhalten (US-003 AK-4); der Filter steht als Parameter in der Adresse (z. B. `system=AISI`).
- **AK-5:** **Gegeben** die Adresse enthält ein Normsystem, das im Katalog nicht vorkommt, **wenn** ich sie öffne, **dann** wird der Filter ignoriert und die Liste ohne diese Einschränkung angezeigt, ohne Fehlermeldung.
- **AK-6:** **Gegeben** kein Werkstoff passt, **wenn** die Liste aktualisiert wird, **dann** erscheint „Keine Treffer“ mit Schaltfläche, die auch den Normsystem-Filter zurücksetzt (US-002 AK-6); das Zurücknehmen des Filters erweitert die Liste wieder (US-002 AK-9).
- **AK-7:** **Gegeben** die Trefferliste ändert sich, **wenn** sie aktualisiert ist, **dann** sagt die Live-Region die Trefferzahl an, auch bei 0 (US-002 AK-7).
- **AK-8:** **Gegeben** der Katalog enthält keine einzige Vergleichsbezeichnung, **wenn** ich die Übersicht ansehe, **dann** wird der Filter „Normsystem“ nicht angeboten (keine leere Auswahl).
- **AK-9:** **Gegeben** der Filter, **wenn** ich ihn bediene, **dann** ist er sichtbar beschriftet, mindestens 44 × 44 CSS-Pixel groß, die Liste aktualisiert sich bei 60 Werkstoffen in höchstens 100 ms (NFR-06), ohne Seitenwechsel; Beschriftung in Deutsch und Französisch (US-004 AK-6).

## Hinweise / offene Fragen
- Entscheidung PO (2026-12-09): Die ergänzten Randfall-AK (AK-2, AK-5, AK-8) sind bestätigt.
- INVEST: Größe S; baut auf US-002 auf; unabhängig von US-009.
- Entscheidung PO (2026-12-09): Der Filter „Normsystem“ gehört zum Umfang von Release 2.
- Hinweis: Die Suche über Vergleichsbezeichnungen existiert bereits (US-002 AK-1) und bleibt unverändert; der Filter ergänzt sie.
- ADR-0004: `OverviewQuery` wird um `system` erweitert (Ergänzung des ADR empfohlen). Keine Schemaänderung nötig; die Liste der Systeme ergibt sich aus den Daten.
- Arbeitsweise (Lehre Release 1): Vorschau und iPhone-Handtest: Filter wählen, zurücknavigieren, Adresse mit Filter neu öffnen (auch aus der Homescreen-App), Hell/Dunkel, VoiceOver sagt Trefferzahl an.
