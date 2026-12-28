---
id: US-022
titel: Englisch als dritte Sprache
feature: F-02
prioritaet: soll
status: fertig
nfr: [NFR-03, NFR-09, NFR-11]
---

# US-022: Englisch als dritte Sprache

**Als** Leser der englischen Buchausgabe oder englischsprachiger Facharbeiter **möchte ich** die App auf Englisch nutzen, **damit** ich sie ohne Deutsch- oder Französischkenntnisse verstehe.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** noch keine Sprache wurde in der App gewählt und die Gerätesprache hat das Präfix `en` (z. B. `en`, `en-US`, `en-GB`), **wenn** ich die App zum ersten Mal öffne, **dann** erscheint sie auf Englisch; für alle anderen Gerätesprachen gilt US-004/AK-1 unverändert.
- **AK-2:** **Gegeben** die App ist geöffnet, **wenn** ich „English“ wähle, **dann** wechseln alle Texte ohne Neuladen, und die Wahl gilt auch nach dem nächsten Öffnen.
- **AK-3:** **Gegeben** Englisch ist gewählt, **wenn** die Detailansicht angezeigt wird, **dann** sind Oberflächentexte, Werkstoffgruppen und Elementnamen englisch; Werkstoffnummer, Kurzname, Norm, Datenquelle und Vergleichsbezeichnungen bleiben unübersetzt.
- **AK-4:** **Gegeben** Englisch ist gewählt, **wenn** Zahlen und Daten angezeigt werden, **dann** folgen sie den englischen Formatregeln, z. B. „0.07“ und „December 9, 2026“.
- **AK-5:** **Gegeben** Englisch ist gewählt, **wenn** Übersicht oder Detailansicht hell oder dunkel angezeigt werden, **dann** gibt es keinen Verstoß gegen WCAG 2.2 AA; auch mit drei Sprachen im Umschalter scrollt die Seite bei 320 px nicht waagerecht.
- **AK-6:** **Gegeben** ein Text fehlt in der englischen Übersetzung, **wenn** `scripts/check.sh` läuft, **dann** schlägt die Prüfung mit Angabe des fehlenden Schlüssels fehl.

## Hinweise / offene Fragen
- Auftrag PO (2026-12-26): Das Repo bleibt das Begleit-Repo beider Buchausgaben; eine englische Version und englische Dokumente kommen hinzu, das deutsche Original bleibt stehen. Die Dokumente liegen unter `docs/en/` mit denselben Dateinamen.
- Diese Story löst für englische Geräte die Regel „jede andere Gerätesprache auf Deutsch“ aus US-004/AK-1 ab.
- Schreibweise: amerikanisches Englisch, Begriffe wie in der englischen Buchausgabe.
- Kein Architekturthema: ADR-0003 sieht weitere Sprachen allein durch Dateien vor (NFR-11). Einzige Codeänderung: ganzzahlige Zeilenhöhe des Titels in der Kopfzeile, weil der Umschalter mit drei Sprachen auf schmalen Geräten in die zweite Zeile rutscht.
- Englisch hat intern den Status `beta`, bis ein Mensch die Texte fachlich geprüft hat (wie Französisch).
- Bestätigt vom PO (2026-12-28): Akzeptanzkriterien, App-Texte und Handtest auf dem iPhone. Offen: Release durch den PO.
