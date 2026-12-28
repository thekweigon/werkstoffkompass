---
id: US-004
titel: Sprache Deutsch und Französisch
feature: F-02
prioritaet: muss
status: released
nfr: [NFR-03, NFR-09, NFR-11]
release: "0.1.0 (2026-12-09); AK-11 mit 0.2.0"
---

# US-004: Sprache Deutsch und Französisch

**Als** Facharbeiter **möchte ich** die App auf Deutsch oder Französisch nutzen, **damit** ich sie in meiner Sprache verstehe.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** noch keine Sprache wurde in der App gewählt und die Gerätesprache (`navigator.language`) hat das Präfix `fr` (z. B. `fr`, `fr-CH`, `fr-BE`), **wenn** ich die App zum ersten Mal öffne, **dann** erscheint sie auf Französisch; bei jeder anderen Gerätesprache auf Deutsch (seit US-022: bei Präfix `en` auf Englisch).
- **AK-2:** **Gegeben** die App ist geöffnet, **wenn** ich die Sprache in der App umstelle, **dann** wechseln alle sichtbaren Texte ohne Neuladen der Seite auf die gewählte Sprache.
- **AK-3:** **Gegeben** eine Sprache ist gewählt, **wenn** Übersicht oder Detailansicht angezeigt werden, **dann** sind Oberflächentexte (einschließlich des Demodaten-Hinweises), Werkstoffgruppen und Elementnamen in dieser Sprache; Werkstoffnummer, Kurzname, Norm, Datenquelle und Vergleichsbezeichnungen bleiben unübersetzt.
- **AK-4:** **Gegeben** eine Sprache ist gewählt, **wenn** Zahlen angezeigt werden (z. B. Gehalt, Trefferzahl), **dann** sind sie nach den Formatregeln der gewählten App-Sprache formatiert (nicht der Gerätesprache), z. B. Dezimalkomma „0,07“.
- **AK-5:** **Gegeben** eine Sprache ist gewählt, **wenn** die App angezeigt wird oder die Sprache umgestellt wird, **dann** hat das `html`-Element das Attribut `lang` mit dem Wert `de` bzw. `fr`, sodass VoiceOver mit der richtigen Aussprache vorliest.
- **AK-6:** **Gegeben** ein Text fehlt in der französischen Übersetzung (Oberfläche oder Katalog: Werkstoffgruppen, Elementnamen), **wenn** `scripts/check.sh` läuft, **dann** schlägt die Prüfung mit Angabe des fehlenden Schlüssels fehl.
- **AK-7:** **Gegeben** ich habe die Sprache in der App umgestellt, **wenn** ich die App schließe und erneut öffne, **dann** erscheint sie in der gewählten Sprache, unabhängig von der Gerätesprache.
- **AK-8:** **Gegeben** die Sprachwahl kann nicht gespeichert werden (Speicher gesperrt oder voll), **wenn** ich die Sprache umstelle, **dann** wechselt die App trotzdem die Sprache für die laufende Sitzung und zeigt keine Fehlermeldung.
- **AK-9:** **Gegeben** die gespeicherte Sprachwahl hat einen unbekannten Wert (z. B. nach späterem Entfernen einer Sprache), **wenn** ich die App öffne, **dann** gilt die Regel aus AK-1.
- **AK-10:** **Gegeben** jede Ansicht der App, **dann** ist der Sprachumschalter erreichbar, trägt eine beschriftete, mit VoiceOver bedienbare Bezeichnung und ist mindestens 44 × 44 CSS-Pixel groß (WCAG 2.2 AA).
- **AK-11:** **Gegeben** in der Sprachregistry ist eine Sprache eingetragen, für die die JavaScript-Laufzeit (`Intl.NumberFormat`/`Intl.DateTimeFormat`) keine Formatregeln kennt, **wenn** `scripts/check.sh` läuft, **dann** schlägt die Prüfung fehl und nennt die betroffene Sprache; so kann eine neue Sprache nicht unbemerkt nach der Gerätesprache formatieren (Sicherung für AK-4 und NFR-11; Entscheidung PO, 2026-12-11, Variante A: Prüfung beim Hinzufügen, kein Rückfall in der App).

## Hinweise / offene Fragen
- Abhängigkeit: Das Übersetzungsgerüst (AK-1, 2, 5, 6) sollte vor oder mit US-001 stehen, damit keine Texte nachträglich ausgelagert werden müssen; AK-3 (Katalogtexte) braucht Katalog (US-001) und Details (US-003). Die Story ist sonst eigenständig.
- Die Struktur muss weitere Sprachen ohne Codeänderung aufnehmen (F-02); Prüfung nur für FR und DE in Release 1.
- Entscheidung PO (2026-12-09): Jeder Sprachcode mit Präfix `fr` gilt als Französisch. Kein sichtbarer Beta-Hinweis für die französischen Texte (intern gelten sie als Beta, bis ein Mensch sie fachlich geprüft hat). Quelle, Norm und Vergleichsbezeichnungen bleiben unübersetzt, der Demodaten-Hinweis wird übersetzt. Alle ergänzten AK sind bestätigt.
