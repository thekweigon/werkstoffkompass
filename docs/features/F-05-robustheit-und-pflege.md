---
id: F-05
titel: Robustheit und Pflege (Nachbesserungen aus Release 1)
stories: [US-014, US-015, US-016, US-017, US-018, US-019, US-021, US-023]
---

# F-05: Robustheit und Pflege

## Beschreibung
Gebündelte Nachbesserungen aus dem Review von Release 1: ein eigener Seitentitel je Ansicht, Laufzeitprüfung des Katalogs mit denselben Datenregeln wie die Prüfkette, ein einheitlicher Rückfall bei fehlenden Katalogtexten und kleine Pflegepunkte (Actions per SHA festschreiben, maskierbares App-Symbol, Kommentar zur Kopfzeile).

## Nutzen
Bessere Orientierung mit Screenreader und im App-Umschalter (Seitentitel), ein Katalog, der auch aus späteren Quellen (Offline-Speicher, Server) nie halb kaputt angezeigt wird, keine technischen Schlüssel in der Oberfläche, sicherere Lieferkette.

## Abgrenzung
- Keine neuen fachlichen Funktionen für Facharbeiter.
- Die Laufzeitprüfung (US-015) ist Voraussetzung für F-03 (US-006), weil nur geprüfte Katalogstände gespeichert werden sollen.

## Stories und Reihenfolge
1. US-015 Katalog zur Laufzeit prüfen (Verweise, Eindeutigkeit) – Größe S, zuerst, da F-03 darauf aufbaut
2. US-016 Einheitlicher Rückfall bei fehlenden Katalogtexten – Größe S
3. US-014 Seitentitel je Ansicht – Größe S
4. US-017 Pflegepunkte (Actions pinnen, maskierbares Symbol, Kommentar) – Größe S
5. US-018 Auslieferung ohne GitHub-App (GitHub Actions und Wrangler, ADR-0010) – Größe M, ergänzt am 2026-12-10 nach Ausfall der Git-Integration
6. US-019 Prüfkette läuft auf macOS und meldet nie falsch grün – Größe S, ergänzt am 2026-12-12 nach Befund im Prüflauf auf dem Mac (Entscheidung PO)
7. US-021 Rauchtest hinter Zugangsschutz (Service Token, ADR-0012) – Größe S, ergänzt am 2026-12-15; setzt US-018 voraus, Token erst nach der Sperre bis 2026-12-21
8. US-023 Auslieferung vom Mac absichern (Build-Kennung, Anleitung) – Größe M, ergänzt am 2026-12-28 nach dem Upload eines veralteten Builds; baut auf dem vorhandenen Stand von US-018 auf

Alle Stories sind voneinander unabhängig lieferbar und können parallel umgesetzt werden (gemeinsame Dateien: Textkataloge `common`/`catalog` und Locks – je Aufgabe nur der eigene Namensraum).
