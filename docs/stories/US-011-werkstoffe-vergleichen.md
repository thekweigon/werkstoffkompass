---
id: US-011
titel: Zwei Werkstoffe nebeneinander vergleichen
feature: F-04
prioritaet: kann
status: zurueckgestellt
nfr: [NFR-03, NFR-07, NFR-08, NFR-09, NFR-12]
---

# US-011: Zwei Werkstoffe nebeneinander vergleichen (zurückgestellt)

**Als** Facharbeiter **möchte ich** zwei Werkstoffe mit ihrer Zusammensetzung nebeneinander sehen, **damit** ich Unterschiede zwischen einem Werkstoff und einer möglichen Alternative auf einen Blick erkenne.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** die Detailansicht eines Werkstoffs A, **wenn** ich „Vergleichen“ wähle, **dann** kann ich einen zweiten Werkstoff B aus dem Katalog auswählen (mit Suche wie in der Übersicht); A ist nicht auswählbar.
- **AK-2:** **Gegeben** A und B sind gewählt, **wenn** die Vergleichsansicht erscheint, **dann** zeigt sie je Werkstoff Werkstoffnummer, Kurzname, Werkstoffgruppe und Norm sowie eine Tabelle mit einer Zeile je Legierungselement, das in mindestens einem der beiden Werkstoffe aufgeführt ist, und je einer Spalte für A und B.
- **AK-3:** **Gegeben** die Vergleichstabelle, **wenn** sie angezeigt wird, **dann** ist der Gehalt je Zelle wie in US-003 AK-2 dargestellt (Bereich, ≤, ≥, fester Wert, „Rest“) und nach der Sprache der App formatiert (US-004 AK-4).
- **AK-4:** **Gegeben** ein Element kommt nur in einem der beiden Werkstoffe vor, **wenn** die Tabelle angezeigt wird, **dann** zeigt die Zelle des anderen Werkstoffs „–“ mit dem für VoiceOver gesprochenen Text „nicht aufgeführt“.
- **AK-5:** **Gegeben** die Tabelle, **wenn** sie aufgebaut wird, **dann** stehen zuerst die Elemente von A in Katalogreihenfolge, danach die nur in B vorkommenden in deren Katalogreihenfolge.
- **AK-6:** **Gegeben** die Vergleichsansicht hat eine eigene Adresse (z. B. `#/compare/<idA>/<idB>`), **wenn** ich sie direkt öffne oder zurücknavigiere, **dann** erscheint derselbe Vergleich, und die Zurück-Schaltfläche der App und die Zurück-Geste führen dorthin zurück, wo ich herkam (US-003 AK-4, AK-10).
- **AK-7:** **Gegeben** eine Adresse mit unbekannter Werkstoffkennung oder zweimal derselben Kennung, **wenn** ich sie öffne, **dann** erscheint „Werkstoff nicht gefunden“ mit Schaltfläche zur Übersicht (US-003 AK-8).
- **AK-8:** **Gegeben** die Vergleichsansicht, **wenn** sie angezeigt wird, **dann** sind Datenquelle je Werkstoff als Text und der Hinweis „Demodaten ohne Gewähr“ vorhanden (US-003 AK-7).
- **AK-9:** **Gegeben** die Vergleichsansicht, **wenn** sie mit VoiceOver bedient wird, **dann** ist die Tabelle mit Spaltenköpfen (`th scope="col"` mit Werkstoffnummer und Kurzname) und Zeilenköpfen (Element) ausgezeichnet.
- **AK-10:** **Gegeben** ein iPhone-Viewport (320–430 px) und Textgröße 200 %, **wenn** die Tabelle angezeigt wird, **dann** ist kein horizontales Scrollen der Seite nötig und alle Bedienelemente sind mindestens 44 × 44 CSS-Pixel groß.
- **AK-11:** **Gegeben** die App ist offline (F-03), **wenn** ich einen Vergleich öffne, **dann** funktioniert er unverändert (NFR-12).
- **AK-12:** **Gegeben** Deutsch und Französisch, **wenn** `scripts/check.sh` läuft, **dann** fehlen keine Texte der Vergleichsansicht in einer Sprache (US-004 AK-6).

## Hinweise / offene Fragen
- INVEST: Größe M; baut auf US-003 auf (und optional US-009 für den Einstieg über Verweise); unabhängig lieferbar. Priorität „kann“, weil der Umfang durch den PO zu bestätigen ist.
- **Zurückgestellt** (Entscheidung PO, 2026-12-09): Der Nebeneinander-Vergleich ist nicht Teil von Release 2. Die Story bleibt als Entwurf für ein späteres Release erhalten und wird nicht umgesetzt, bis der PO sie freigibt; der Status bleibt `neu`.
- Nicht enthalten: Vergleich von mehr als zwei Werkstoffen, Bewertung („besser/schlechter“), Berechnung von Äquivalenten.
- ADR-0004: Route `compare` ergänzen (nur benannt).
- Arbeitsweise (Lehre Release 1): Vorschau und iPhone-Handtest: Vergleich eines Stahls mit einem Aluminium (viele Elemente nur auf einer Seite), 320 px Breite, 200 % Textgröße, VoiceOver, Zurück-Navigation.
- **Projektabschluss (Entscheidung PO, 2026-12-29):** Der Werkstoffkompass wird nicht weiterentwickelt und bleibt nur Begleit-Repo zum Buch. Die Story wird nicht weiter umgesetzt; Status `zurueckgestellt`.
