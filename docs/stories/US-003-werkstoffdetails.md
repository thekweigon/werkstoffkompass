---
id: US-003
titel: Werkstoffdetails anzeigen
feature: F-01
prioritaet: muss
status: released
nfr: [NFR-03, NFR-07]
release: "0.1.0 (2026-12-09)"
---

# US-003: Werkstoffdetails anzeigen

**Als** Facharbeiter **möchte ich** die Details eines Werkstoffs sehen, **damit** ich weiß, was seine Spezifika sind, insbesondere die Legierungselemente und ihr Gehalt.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** ich habe einen Werkstoff gewählt, **wenn** die Detailansicht erscheint, **dann** sehe ich seine Metadaten: Werkstoffnummer, Kurzname, Werkstoffgruppe, Norm und, falls im Katalog vorhanden, gebräuchliche Vergleichsbezeichnungen (z. B. AISI).
- **AK-2:** **Gegeben** die Detailansicht, **wenn** sie angezeigt wird, **dann** enthält sie eine Tabelle mit je einer Zeile pro Legierungselement des Katalogeintrags mit Elementsymbol, Elementname und Gehalt in Massen-%. Darstellung des Gehalts: Bereich „min – max“, nur Maximum „≤ max“, nur Minimum „≥ min“, fester Wert ohne Zeichen, Basiselement „Rest“.
- **AK-3:** **Gegeben** die Detailansicht, **wenn** sie angezeigt wird, **dann** entspricht die Reihenfolge der Elementzeilen der Reihenfolge der Elemente im Katalogeintrag.
- **AK-4:** **Gegeben** ich habe in der Übersicht Suche und Filter gesetzt und gescrollt, **wenn** ich aus der Detailansicht über die Zurück-Schaltfläche der App oder die Zurück-Geste zurück navigiere, **dann** sehe ich die Übersicht mit unveränderter Suche, unverändertem Filter und unveränderter Scrollposition.
- **AK-5:** **Gegeben** die Detailansicht hat eine eigene Adresse (URL) je Werkstoff, **wenn** ich sie direkt aufrufe (auch in neuem Tab/frisch gestarteter App), **dann** wird der Werkstoff angezeigt.
- **AK-6:** **Gegeben** die Detailansicht, **wenn** sie mit VoiceOver bedient wird, **dann** ist die Elementtabelle als Tabelle mit Spaltenköpfen (`th` mit `scope`) ausgezeichnet.
- **AK-7:** **Gegeben** die Detailansicht, **wenn** sie angezeigt wird, **dann** ist die Datenquelle des Werkstoffs als Text angegeben (Titel, Herausgeber, Lizenz) – ohne Link – und ein Hinweis, dass es sich um Demodaten ohne Gewähr handelt.
- **AK-8:** **Gegeben** eine Adresse mit unbekannter Werkstoffkennung, **wenn** ich sie aufrufe, **dann** erscheint ein Hinweis „Werkstoff nicht gefunden“ mit einer Schaltfläche zurück zur Übersicht.
- **AK-9:** **Gegeben** die Detailansicht ist per direkter Adresse aufgerufen und der Katalog lässt sich nicht laden, **wenn** die Ansicht erscheint, **dann** sehe ich dieselbe Fehlermeldung mit „Erneut versuchen“ wie in US-001 AK-5.
- **AK-10:** **Gegeben** die Detailansicht wird als installierte Homescreen-App (ohne Browser-Leiste) geöffnet, **wenn** ich zurück will, **dann** steht eine sichtbare Zurück-Schaltfläche in der App zur Verfügung, mindestens 44 × 44 CSS-Pixel groß.
- **AK-11:** **Gegeben** ein Katalogeintrag hat keine Vergleichsbezeichnungen, **wenn** die Detailansicht erscheint, **dann** wird das Feld Vergleichsbezeichnungen samt Beschriftung nicht angezeigt (kein leeres Feld, kein „undefined“).

## Hinweise / offene Fragen
- Entscheidung PO (2026-12-09): Die Quelle wird nur als Text angezeigt, ohne Link, solange die Quell-URL nicht öffentlich erreichbar ist (der Link des Demokatalogs zeigt auf das private Repository). Die URL bleibt in den Daten.
- Entscheidung PO (2026-12-09): Das Basiselement („Rest“) steht in der Elementtabelle zuerst. Umsetzung über die Katalogdaten (Neulieferung durch das Datenteam), nicht durch Umsortieren in der App (AK-3 bleibt: Reihenfolge wie im Katalog).
- Abhängigkeit: AK-4 setzt Suche/Filter (US-002) voraus. Direkte Adressen auf statischem Hosting (AK-5) sind eine Architekturfrage (z. B. Adressen mit `#`); der Architekt entscheidet.
- Weitere Felder (mechanische Eigenschaften, typische Anwendungen) sind nicht Teil von Release 1; es gelten nur die Felder aus AK-1/AK-2 (Vision: Metadaten und Legierungselemente).
- Entscheidung PO (2026-12-09): Gehaltsdarstellung wie in AK-2; fehlende Vergleichsbezeichnungen werden ausgeblendet; Reihenfolge der Elemente wie im Katalog. Alle ergänzten AK sind bestätigt.
