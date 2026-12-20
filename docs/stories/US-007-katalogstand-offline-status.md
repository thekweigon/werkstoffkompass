---
id: US-007
titel: Katalogstand und Offline-Status anzeigen
feature: F-03
prioritaet: soll
status: in-arbeit
nfr: [NFR-03, NFR-07, NFR-09]
---

# US-007: Katalogstand und Offline-Status anzeigen

**Als** Facharbeiter **möchte ich** sehen, welchen Katalogstand ich gerade nutze und ob ich offline bin, **damit** ich einschätzen kann, wie aktuell die angezeigten Werte sind.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** ein Katalog ist geladen, **wenn** ich die Übersicht ansehe, **dann** zeigt eine Statuszeile „Katalogstand“ mit dem Datum der Datenfassung (`catalogVersion`), formatiert nach den Regeln der gewählten App-Sprache (nicht der Gerätesprache).
- **AK-2:** **Gegeben** die Statuszeile ist sichtbar, **wenn** ich die Sprache umstelle, **dann** wechseln Beschriftung und Datumsformat ohne Neuladen (US-004 AK-2, AK-4).
- **AK-3:** **Gegeben** die letzte Prüfung auf einen neuen Katalogstand scheiterte an der Verbindung (kein Netz, Zeitlimit), **wenn** ich die Übersicht ansehe, **dann** zeigt die Statuszeile zusätzlich den Hinweis „Offline – gespeicherter Stand“; die Bedienung bleibt unverändert möglich.
- **AK-4:** **Gegeben** der Hinweis „Offline“ ist sichtbar, **wenn** eine erneute Prüfung mit Netz gelingt, **dann** verschwindet der Hinweis, ohne dass die Seite neu geladen werden muss.
- **AK-5:** **Gegeben** die Prüfung auf einen neuen Stand war erfolgreich, **wenn** ich die Übersicht ansehe, **dann** erscheint kein Offline-Hinweis.
- **AK-6:** **Gegeben** der Katalog lädt noch, ist nicht ladbar oder leer, **wenn** die jeweilige Ansicht erscheint, **dann** zeigt sie keine Statuszeile mit Katalogstand (kein „undefined“, kein leeres Datum).
- **AK-7:** **Gegeben** die Statuszeile, **wenn** sich der Offline-Hinweis ändert, **dann** wird die Änderung für VoiceOver höflich angesagt (`aria-live="polite"`), ohne den Fokus zu bewegen; Kontrast ≥ 4,5:1 in hellem und dunklem Modus (NFR-03).
- **AK-8:** **Gegeben** die Übersicht auf einem iPhone-Viewport (320–430 px) bei Textgröße 200 %, **wenn** die Statuszeile angezeigt wird, **dann** gibt es kein horizontales Scrollen und enthaltene Bedienelemente sind mindestens 44 × 44 CSS-Pixel groß (NFR-07).
- **AK-9:** **Gegeben** Französisch und Deutsch, **wenn** `scripts/check.sh` läuft, **dann** fehlen keine Texte der Statuszeile in einer Sprache (US-004 AK-6, NFR-09).

## Hinweise / offene Fragen
- INVEST: Größe S; unabhängig von US-008, setzt US-006 voraus (Quelle für „Stand“ und „Offline“).
- Entscheidung PO (2026-12-09): Es gibt **keine Altersgrenze und keine Warnung** „Katalog ist älter als …“; es wird nur das Datum angezeigt. Die ergänzten Randfall-AK (AK-4, AK-6) sind bestätigt. Eine spätere Warnung bräuchte eine Schwelle als neue fachliche Regel und ein zusätzliches AK.
- „Offline“ bedeutet hier: die letzte Katalogprüfung ist an der Verbindung gescheitert. `navigator.onLine` ist auf iOS nicht verlässlich und darf nicht allein entscheiden; Umsetzung entscheidet der Architekt.
- Das Datumsformat läuft über das einzige Formatmodul `src/i18n/format.ts` (ADR-0003, Guard G3); das Modul ist um eine Datumsformatierung zu erweitern (ein Schreiber je Schritt, siehe Plan).
- Arbeitsweise (Lehre Release 1): Vorschau und iPhone-Handtest: Statuszeile in Hell/Dunkel, Deutsch/Französisch, größte Textgröße, Flugmodus an/aus; VoiceOver sagt den Wechsel an.
