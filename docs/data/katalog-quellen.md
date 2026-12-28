# Demokatalog: Quellen und Grenzen

Stand: 2026-12-09 · Datei: `public/data/catalog.json` · Schema: v1 (ADR-0002) · `catalogVersion` 2026-12-09

## Was der Katalog enthält

41 Werkstoffe in drei Gruppen:

| Gruppe | Anzahl | Normen (Bezug der Grenzwerte) |
|---|---|---|
| Stähle (`steel`) | 14 | EN 10025-2, EN 10083-2, EN 10083-3, EN 10084, EN 10087, EN ISO 683-17, EN ISO 4957 |
| Nichtrostende Stähle (`stainless-steel`) | 14 | EN 10088-3 (Langprodukte) |
| Aluminium (`aluminium`) | 13 | EN 573-3 |

Je Werkstoff: Werkstoffnummer, Kurzname, Gruppe, Norm, Grenzwerte der chemischen Zusammensetzung in Massen-% (Bereich, Höchst- oder Mindestwert; Basiselement als „Rest“ jeweils am Ende), bei 36 Werkstoffen eine gebräuchliche Vergleichsbezeichnung (AISI, UNS oder AA). 5 Werkstoffe haben bewusst keine Vergleichsbezeichnung (US-003 AK-11).

## Herkunft und Nutzungsgrundlage

- Die Werte sind **Faktenangaben** (Grenzwerte der chemischen Zusammensetzung) zu genormten, weltweit gebräuchlichen Werkstoffen. Übernommen wurden **keine Normtexte, keine Tabellen im Ganzen und keine Inhalte aus Quellen mit ShareAlike- oder Copyleft-Pflichten**.
- Die Zusammenstellung wurde von einem separaten KI-Team im Auftrag des Product Owners erstellt und wird unter **CC0 1.0** bereitgestellt.
- Die Grenzwerte stammen aus dem allgemein zugänglichen Fachwissen über die genannten Normen. **Sie wurden nicht einzeln gegen die Normen oder Herstellerdatenblätter geprüft**, weil die Quellen aus der Arbeitsumgebung nicht abrufbar waren. Deshalb gibt es im Katalog nur eine Quelle (`werkstoffkompass-demo`), die auf dieses Dokument verweist.
- Bei Werten, die von der Erzeugnisform abhängen (z. B. Schwefel bei nichtrostenden Stählen), gilt die Angabe für Langprodukte (EN 10088-3). Bei Titan-stabilisierten Sorten (1.4541, 1.4571) ist nur die Obergrenze angegeben; die Untergrenze hängt vom Kohlenstoffgehalt ab.
- Vergleichsbezeichnungen sind **Näherungen** für die Orientierung, keine Gleichwertigkeitsaussagen.

## Demodaten ohne Gewähr

Der Katalog dient der Demonstration der App (Release 1). Er ersetzt weder Norm noch Werkstoffprüfzeugnis. In der App wird das je Werkstoff angezeigt (US-003 AK-7).

## Offene Prüfung durch den Product Owner

- [x] Fachliche Stichprobe der Grenzwerte – geprüft und bestätigt durch den PO (2026-12-09)
- [x] Vergleichsbezeichnungen prüfen – geprüft und bestätigt durch den PO (2026-12-09)
- [x] Freigabe, dass der Katalog in Release 1 ausgeliefert wird – freigegeben durch den PO (2026-12-09)
