---
id: F-04
titel: Normvergleich und Entsprechungen
stories: [US-009, US-010, US-011]
---

# F-04: Normvergleich und Entsprechungen

## Beschreibung
Der Facharbeiter sieht zu einem Werkstoff die Entsprechungen in anderen Normsystemen (im Umfang des Demokatalogs: AISI, UNS, AA), findet Werkstoffe über ein Normsystem und kann, falls vom PO gewünscht, zwei Werkstoffe nebeneinander vergleichen. Alle Aussagen sind Näherungen zur Orientierung, keine Gleichwertigkeitsaussagen (siehe `docs/data/katalog-quellen.md`).

## Nutzen
Wer eine Bezeichnung aus einem anderen System kennt (z. B. AISI 304) oder einen Ersatz sucht, kommt schneller zum passenden Werkstoff und erkennt Unterschiede in der Zusammensetzung.

## Abgrenzung
- Nur Daten des Demokatalogs; keine echten, lizenzpflichtigen Normdaten, keine Gleichwertigkeitsbewertung (gleichwertig/ähnlich), keine Berechnung.
- Kein Vergleich von mehr als zwei Werkstoffen, keine mechanischen Eigenschaften (nicht im Katalog).
- Die Suche nach Vergleichsbezeichnungen besteht bereits (US-002 AK-1) und wird nicht neu spezifiziert.

## Stories und Reihenfolge
1. US-009 Entsprechungen in der Detailansicht (nach Normsystem, mit Verweis auf Werkstoffe mit gleicher Bezeichnung) – Größe M
2. US-010 Nach Normsystem filtern – Größe S
3. US-011 Zwei Werkstoffe nebeneinander vergleichen – Größe M, Priorität „kann“, **zurückgestellt** (nicht in Release 2)

Entscheidung PO (2026-12-09): Release 2 umfasst Entsprechungen je Normsystem, Verweise auf Werkstoffe mit gleicher Bezeichnung (US-009) und den Filter „Normsystem“ (US-010). Wortlaut: „Entsprechungen in anderen Normen“ mit Hinweis „Näherung ohne Gewähr“. US-011 ist zurückgestellt.

## Datenlage Demokatalog (Befund, Stand Katalog 2026-12-09)
- 36 von 41 Werkstoffen haben genau eine Vergleichsbezeichnung; 3 Normsysteme kommen vor: AISI (22), AA (13), UNS (1).
- Genau eine Bezeichnung (AISI 1045) trägt zwei Werkstoffe; alle anderen sind eindeutig. Querverweise zwischen Werkstoffen wären mit dem Demokatalog daher kaum sichtbar.
- Für eine aussagekräftige Funktion braucht es mehr Daten, vor allem weitere UNS-Einträge und ggf. weitere Systeme. Das liefert das Datenteam per Pull Request nach `docs/data/katalog-liefervertrag.md`; ob das in Release 2 gewünscht ist, entscheidet der PO.

## Auswirkungen auf Katalogformat und Liefervertrag
- **Entscheidung PO (2026-12-09): Minimalvariante.** Das Datenteam liefert optional mehr UNS-Einträge per Pull Request. Schema v1.0.0 bleibt unverändert. Der Liefervertrag wird ergänzt um (a) die Liste der zulässigen Normsysteme mit fester Schreibweise (heute `AISI`, `UNS`, `AA`), (b) die Regel „je Werkstoff höchstens ein Eintrag je Kombination aus System und Wert“ und (c) eine Datenregel in Prüfstufe 26 (`system` aus der Liste). Weitere Systeme oder Bezeichnungen liefert das Datenteam per Pull Request; die App muss dafür nicht geändert werden (Filterliste und Anzeige leiten sich aus den Daten ab).
- **Erweiterte Variante (nicht gewählt, nur bei stärkerer Fachlogik später):** Eine kompatible Schemaerweiterung 1.1.0, z. B. ein Katalogfeld `designationSystems[]` (`id`, `order`) analog zu `groups` für Reihenfolge und Filterliste. Ältere App-Stände müssen unbekannte Zusatzfelder ignorieren (siehe US-015 AK-8). Das wäre eine Vertragsänderung nach ADR-0002 und braucht Abstimmung mit dem Datenteam.
- Nicht vorgesehen: ausdrückliche Querverweise zwischen Werkstoffen im Katalog oder Gütestufen („gleichwertig“, „ähnlich“); das wäre Schema v2 oder eine größere 1.x-Erweiterung und eine neue fachliche Regel, die der PO erst festlegen müsste.
- Bezeichnungen von Normsystemen sind Eigennamen und werden nicht übersetzt (analog F-02 Abgrenzung); Oberflächentexte dazu stehen im Textkatalog.

## Auswirkungen auf Architektur (nur benannt)
- ADR-0004: `OverviewQuery` erhält `system`, eine Route `compare` käme für US-011 hinzu; Erweiterung des Routers, kein neues ADR zwingend, Ergänzung des ADR empfohlen.
- ADR-0002: bei der erweiterten Variante Vertragsänderung 1.1.0.
- Fachlogik bleibt framework-frei in `src/domain/` (ADR-0005); Zahlformat und Datum nur über `format.ts` (ADR-0003).
