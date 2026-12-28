# Test-Fixtures für den Katalog

Alle Dateien hier sind **synthetische Testdaten** und keine Katalogdaten für den Produktbetrieb. Die Quelle `test-source` verweist auf `https://example.invalid/test` (nicht erreichbar, absichtlich). Die Zusammensetzungen sind plausibel, aber nicht als Fachdaten zu verwenden; `Mn value 0.7` bei EN AW-5083 ist erfunden, um die Gehaltsform `value` abzudecken.

Konvention (siehe ADR-0002 „Änderung Release 2“, Stufe 26):

- `*.catalog.json` sind gültig und werden von `scripts/check.d/26-catalog.sh` geprüft.
- `invalid-*.json` sind absichtlich ungültig und müssen von Stufe 26 **und** von `parseCatalog` abgelehnt werden. `invalid-rule-<id>.json` verletzt genau eine Integritätsregel mit der Kennung `<id>` (Liste: `DATA_RULES` in `scripts/check.d/lib/catalog-check.mjs`).
- `delivery-invalid-<id>.json` verletzt genau eine Lieferregel: Stufe 26 lehnt ab, `parseCatalog` akzeptiert (die App braucht die Regel zur Laufzeit nicht).
- `future-minor.json` passt auf **kein** Muster und wird von Stufe 26 bewusst nicht geprüft; `parseCatalog` muss ihn akzeptieren (US-015/AK-8).
- Die `invalid-rule-*`-Fixtures und `untranslated.catalog.json` sind von `small.catalog.json` abgeleitet.

| Datei                            | Zweck                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `small.catalog.json`             | 8 Werkstoffe in bewusst unsortierter Reihenfolge: alle drei Gruppen (Gruppen-`order` 1/2/3), alle fünf Gehaltsformen (Bereich `min`+`max`, nur `max`, nur `min` bei S355J2/Al, fester `value` bei EN AW-5083/Mn, `balance`), Werkstoffe ohne Vergleichsbezeichnung (`1.0037`, `1.0570`, `en-aw-5083`), Sortierfallen (`1.4016` vor `1.4301` vor `1.4404`, `1.0037` vor `1.0570`, `EN AW-2024` < `5083` < `6082`), Aluminium mit `EN AW-…`-Nummer. Jeder Werkstoff nennt das Basiselement (`balance`) zuerst. |
| `empty.catalog.json`             | gültiger Katalog ohne Werkstoffe (US-001/AK-9)                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `invalid-unknown-major.json`     | `schemaVersion: "2.0.0"`, wird vom Parser abgelehnt (`format`)                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `invalid-missing-materials.json` | Pflichtfeld `materials` fehlt, wird vom Parser abgelehnt (`format`)                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `future-minor.json`              | `schemaVersion: "1.9.0"` mit zusätzlichen Feldern auf Wurzel-, Werkstoff- und Gehaltsebene; muss von `parseCatalog` akzeptiert werden, unbekannte Felder werden ignoriert (US-015/AK-8). Von Stufe 26 nicht geprüft (Schema v1.0.0 kennt die Felder nicht). |
| `untranslated.catalog.json`      | gültiger Katalog mit Gruppe `test-group-untranslated` und Element `Xx` (Werkstoff `test-untranslated`), die in keinem Textkatalog `src/i18n/locales/*/catalog.json` stehen; Zweck: Rückfall auf die Kennung bei fehlender Übersetzung (US-016). Nicht in Stufe 25 prüfen (Stufe 25 liest nur den Demokatalog). |
| `invalid-rule-ref-group.json`    | Werkstoff mit `group`, die es nicht gibt (Regel `ref-group`) |
| `invalid-rule-ref-source.json`   | Werkstoff mit `sourceId`, die es nicht gibt (`ref-source`) |
| `invalid-rule-unique-material-id.json` | zwei Werkstoffe mit gleicher `id` (`unique-material-id`) |
| `invalid-rule-unique-material-number.json` | zwei Werkstoffe mit gleicher `number` (`unique-material-number`) |
| `invalid-rule-unique-element.json` | Element `Si` doppelt in einem Werkstoff (`unique-element`) |
| `invalid-rule-min-le-max.json`   | `min` größer als `max` (`min-le-max`) |
| `invalid-rule-single-balance.json` | zwei Elemente mit `balance` in einem Werkstoff (`single-balance`) |
| `invalid-rule-unique-group-id.json` | Gruppen-`id` doppelt (`unique-group-id`) |
| `invalid-rule-unique-group-order.json` | Gruppen-`order` doppelt (`unique-group-order`) |
| `invalid-rule-unique-designation.json` | `1.4301` führt `AISI` mit den Werten `304` und ` 304 ` (normalisiert gleich) doppelt (`unique-designation`) |
| `delivery-invalid-designation-system.json` | Bezeichnungssystem `XYZ` außerhalb von AISI/UNS/AA; Lieferregel `designation-system`, von `parseCatalog` akzeptiert |
| `designations.catalog.json` | gültig, abgeleitet von `small.catalog.json`, für US-009: `AISI 304` an zwei Werkstoffen (`1.4301`, `test-304-variant` mit ` 304 `), `AISI 304L` getrennt (304 ≠ 304L), UNS `S30400` in den Schreibweisen `S30400`/`S 30400`/`s30400` an drei Werkstoffen, `AISI 316L` und `316` an `1.4404`, `AA 6082` an zwei Werkstoffen, Systeme AISI/UNS/AA, Werkstoffe ohne `designations` (`1.0037`, `1.0570`, `en-aw-5083`). Erwartungen aus den Daten berechnen. |
| `delivery-invalid-unique-source-id.json` | Quellen-`id` doppelt; Lieferregel `unique-source-id`, von `parseCatalog` akzeptiert |

Tests leiten Erwartungen (Anzahl, Reihenfolge, Gruppen) aus diesen Dateien ab, statt Werte fest zu kodieren.
