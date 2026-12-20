---
id: US-014
titel: Seitentitel je Ansicht
feature: F-05
prioritaet: soll
status: in-arbeit
nfr: [NFR-03, NFR-09]
---

# US-014: Seitentitel je Ansicht

**Als** Facharbeiter, der VoiceOver nutzt oder zwischen Apps wechselt, **möchte ich**, dass jede Ansicht einen eigenen, aussagekräftigen Seitentitel hat, **damit** ich weiß, wo ich bin (WCAG 2.2, Kriterium 2.4.2).

## Akzeptanzkriterien
- **AK-1:** **Gegeben** die Übersicht, **wenn** sie angezeigt wird, **dann** lautet `document.title` „Werkstoffübersicht – Werkstoffkompass“ (Deutsch) bzw. die französische Entsprechung.
- **AK-2:** **Gegeben** die Detailansicht eines Werkstoffs, **wenn** sie angezeigt wird, **dann** lautet der Titel „<Werkstoffnummer> <Kurzname> – Werkstoffkompass“ (z. B. „1.4301 X5CrNi18-10 – Werkstoffkompass“); Nummer und Kurzname sind unübersetzt.
- **AK-3:** **Gegeben** eine Adresse mit unbekannter Werkstoffkennung, **wenn** „Werkstoff nicht gefunden“ erscheint, **dann** lautet der Titel „Werkstoff nicht gefunden – Werkstoffkompass“.
- **AK-4:** **Gegeben** der Katalog lädt noch, ist nicht ladbar oder leer, **wenn** die jeweilige Ansicht erscheint, **dann** hat die Seite einen Titel ohne Platzhalter oder „undefined“: Lade- und Fehlerzustand zeigen „Werkstoffkompass“, bei Detail-Adresse zusätzlich die Ansichtsbezeichnung „Werkstoff“.
- **AK-5:** **Gegeben** ich navigiere zwischen Ansichten (vor, zurück, Adresse direkt öffnen), **wenn** die Ansicht wechselt, **dann** ändert sich der Titel mit (US-003 AK-4, AK-5).
- **AK-6:** **Gegeben** ich stelle die Sprache um, **wenn** die Ansicht neu dargestellt wird, **dann** wechselt auch der Titel in die gewählte Sprache ohne Neuladen (US-004 AK-2).
- **AK-7:** **Gegeben** jede Ansicht, **wenn** die automatische Barrierefreiheitsprüfung läuft, **dann** besteht die Regel „Seite hat einen nichtleeren Titel“ (axe `document-title`) in jeder Ansicht, in beiden Sprachen, in hellem und dunklem Modus.
- **AK-8:** **Gegeben** neue Ansichten späterer Stories (z. B. Vergleich, US-011), **wenn** sie hinzukommen, **dann** prüft ein Test, dass jede Route einen Titel liefert; eine Route ohne Titel lässt die Prüfkette scheitern.
- **AK-9:** **Gegeben** Französisch und Deutsch, **wenn** `scripts/check.sh` läuft, **dann** fehlen keine Titeltexte in einer Sprache (US-004 AK-6, NFR-09).

## Hinweise / offene Fragen
- INVEST: Größe S; unabhängig lieferbar; berührt Übersicht und Detail (F-01) und die Textkataloge.
- Entscheidung PO (2026-12-09): Form des Titels „<Ansicht> – Werkstoffkompass“, bei Detail „<Nummer> <Kurzname> – Werkstoffkompass“ (AK-1 bis AK-3). Die ergänzten Randfall-AK (AK-4, AK-8) sind bestätigt. Der Titel erscheint auf iOS u. a. im Tab-Wechsler und im Verlauf.
- Hinweis zu AK-8: Solange US-011 zurückgestellt ist, gibt es keine Vergleichsroute; die Prüfung gilt für alle vorhandenen Routen.
- Quelle: Review-Hinweis zu Release 1 (STATUS.md, Backlog); die statische Fassung in `index.html` („Werkstoffkompass“) bleibt als Titel vor dem Start der Skripte.
- Arbeitsweise (Lehre Release 1): Vorschau und iPhone-Handtest: Titel im Safari-Tab-Wechsler und im Verlauf prüfen, VoiceOver beim Seitenwechsel.
