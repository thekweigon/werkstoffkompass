---
id: US-001
titel: Werkstoffübersicht
feature: F-01
prioritaet: muss
status: released
nfr: [NFR-03, NFR-05, NFR-07, NFR-08, NFR-10]
release: "0.1.0 (2026-12-09)"
---

# US-001: Werkstoffübersicht

**Als** Facharbeiter **möchte ich** alle Werkstoffe des Katalogs in einer Übersicht sehen, **damit** ich mir schnell einen Überblick verschaffe und einen Werkstoff auswählen kann.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** der Demokatalog ist hinterlegt, **wenn** ich die App öffne, **dann** zeigt die Liste genau so viele Einträge, wie der Katalog Werkstoffe enthält, und jeder Werkstoff des Katalogs kommt genau einmal vor.
- **AK-2:** **Gegeben** die Übersicht wird angezeigt, **wenn** ich einen Eintrag ansehe, **dann** zeigt er Werkstoffnummer, Kurzname und Werkstoffgruppe (und keine weiteren Pflichtangaben).
- **AK-3:** **Gegeben** die Übersicht wird angezeigt, **wenn** ich einen Eintrag antippe, **dann** öffnet sich die Detailansicht dieses Werkstoffs (US-003).
- **AK-4:** **Gegeben** die Übersicht wird angezeigt, **wenn** ich die Liste betrachte, **dann** ist sie nach Werkstoffgruppe und innerhalb der Gruppe nach Werkstoffnummer aufsteigend sortiert.
- **AK-5:** **Gegeben** der Katalog lässt sich nicht laden (z. B. keine Verbindung oder Server-Fehler), **wenn** ich die App öffne, **dann** sehe ich eine verständliche Fehlermeldung statt einer leeren Liste und eine Schaltfläche „Erneut versuchen“.
- **AK-6:** **Gegeben** die Übersicht, **wenn** sie mit einem Screenreader (VoiceOver) bedient wird, **dann** ist jeder Eintrag als Ganzes vorlesbar (Werkstoffnummer, Kurzname, Werkstoffgruppe) und als einzelnes bedienbares Element auswählbar (WCAG 2.2 AA).
- **AK-7:** **Gegeben** die Fehlermeldung aus AK-5 wird angezeigt, **wenn** ich „Erneut versuchen“ wähle und der Katalog nun ladbar ist, **dann** verschwindet die Fehlermeldung und die Liste gemäß AK-1 erscheint.
- **AK-8:** **Gegeben** der Katalog wird geladen, **wenn** er noch nicht vorliegt, **dann** sehe ich einen Ladehinweis, der für Screenreader angesagt wird, und weder Fehlermeldung noch leere Liste.
- **AK-9:** **Gegeben** der Katalog ist ladbar, enthält aber keine Werkstoffe, **wenn** ich die App öffne, **dann** sehe ich einen Hinweis „Katalog ist leer“ statt einer leeren Seite.
- **AK-10:** **Gegeben** die Übersicht, **wenn** ich sie auf einem iPhone-Viewport (Breite 320–430 px) ansehe, **dann** ist kein horizontales Scrollen nötig und jeder antippbare Eintrag ist mindestens 44 × 44 CSS-Pixel groß (Handschuhe, WCAG 2.2 AA).

## Hinweise / offene Fragen
- Abhängigkeit: AK-3 setzt eine Detailansicht (US-003) voraus; bis dahin genügt im Test ein Platzhalter-Ziel. US-001 ist sonst eigenständig lieferbar (Gerüst: Katalog laden, Liste).
- Der Demokatalog umfasst etwa 30–60 Werkstoffe der Gruppen Stähle, nichtrostende Stähle und Aluminium aus lizenzfreien, öffentlichen Quellen. Die Quellen werden im Katalog dokumentiert.
- Das Katalogformat ist zugleich der Vertrag für eine spätere gemeinsame Nutzung mit einer Partner-Anwendung (Erweiterung nach Release 1, siehe Vision; kein Akzeptanzkriterium dieser Story).
- Entscheidung PO (2026-12-09): Sortierung nach Werkstoffgruppe, dann Werkstoffnummer. Das Feld „Werkstoffnummer“ gilt für alle Einträge; bei Aluminium steht dort die EN-AW-Nummer. Alle ergänzten AK sind bestätigt.
