---
id: US-015
titel: Katalog zur Laufzeit prüfen (Verweise und Eindeutigkeit)
feature: F-05
prioritaet: muss
status: in-arbeit
nfr: [NFR-10, NFR-13, NFR-14]
---

# US-015: Katalog zur Laufzeit prüfen (Verweise und Eindeutigkeit)

**Als** Facharbeiter **möchte ich**, dass die App einen Katalog mit widersprüchlichen Daten nicht anzeigt, **damit** ich mich nicht auf falsch verknüpfte oder doppelte Werkstoffe verlasse, auch wenn der Katalog später aus einer anderen Quelle als der Auslieferung kommt (gespeicherter Stand, Server).

## Akzeptanzkriterien
- **AK-1:** **Gegeben** ein gültiger Katalog (Demokatalog und alle gültigen Fixtures `*.catalog.json`, auch mit leerer Werkstoffliste), **wenn** `parseCatalog` ihn prüft, **dann** wird er akzeptiert (keine Falschmeldung, US-001 AK-9).
- **AK-2:** **Gegeben** ein Werkstoff verweist mit `group` auf eine Gruppe, die in `groups` fehlt, **wenn** der Katalog geprüft wird, **dann** wird er mit Fehlerart `format` abgelehnt und die Fehlermeldung nennt den Pfad des Werkstoffs.
- **AK-3:** **Gegeben** ein Werkstoff verweist mit `sourceId` auf eine Quelle, die in `sources` fehlt, **wenn** der Katalog geprüft wird, **dann** wird er mit Fehlerart `format` abgelehnt (Pfad genannt).
- **AK-4:** **Gegeben** zwei Werkstoffe haben dieselbe `id` oder dieselbe `number`, **wenn** der Katalog geprüft wird, **dann** wird er mit Fehlerart `format` abgelehnt (Pfad und doppelter Wert genannt).
- **AK-5:** **Gegeben** ein Werkstoff führt ein Element mehrfach auf, hat `min` größer als `max`, oder hat mehr als ein Basiselement (`balance`), **wenn** der Katalog geprüft wird, **dann** wird er mit Fehlerart `format` abgelehnt.
- **AK-6:** **Gegeben** zwei Gruppen haben dieselbe `id` oder dieselbe `order`, **wenn** der Katalog geprüft wird, **dann** wird er mit Fehlerart `format` abgelehnt.
- **AK-7:** **Gegeben** ein abgelehnter Katalog beim Start ohne gespeicherten Stand, **wenn** die App öffnet, **dann** erscheint die Fehlermeldung mit „Erneut versuchen“ innerhalb von 10 s (US-001 AK-5, NFR-10); ein abgelehnter Katalog ersetzt nie einen gespeicherten Stand (US-006 AK-8, NFR-13).
- **AK-8:** **Gegeben** ein Katalog mit höherer Nebenversion (1.x) und zusätzlichen, dieser App-Version unbekannten Feldern, **wenn** er geprüft wird, **dann** wird er akzeptiert und die unbekannten Felder werden ignoriert; ein Katalog mit anderer Hauptversion wird abgelehnt (ADR-0002).
- **AK-9:** **Gegeben** alle absichtlich ungültigen Fixtures `invalid-*.json`, **wenn** sowohl die Prüfkette (Stufe 26) als auch `parseCatalog` sie prüfen, **dann** lehnen beide jede dieser Dateien ab, und jede Datenregel aus `docs/data/katalog-liefervertrag.md` („Datenregeln“) hat mindestens eine solche Datei (NFR-14).

## Hinweise / offene Fragen
- Entscheidung PO (2026-12-09): Die ergänzten Randfall-AK (AK-6, AK-8) und NFR-14 sind bestätigt.
- INVEST: Größe S; unabhängig lieferbar; **Voraussetzung für US-006**, weil nur geprüfte Stände gespeichert werden.
- Die Regeln sind die bereits geltenden Datenregeln aus Stufe 26 und dem Liefervertrag; es entstehen keine neuen fachlichen Regeln (AK-6 und AK-8 ergänzen Randfälle).
- Wirkung: Ein Katalog, der heute noch angezeigt würde (z. B. Werkstoff mit unbekannter Gruppe), wird abgelehnt. Der gelieferte Demokatalog besteht Stufe 26 bereits; Fixtures und Tests, die absichtlich widersprüchliche Daten brauchen, nutzen `invalid-*.json`.
- Ablehnung ganzer Kataloge statt einzelner Werkstoffe ist bewusst (alles oder nichts, NFR-13); ein teilweise angezeigter Katalog wäre fachlich irreführend.
- Widerspruch: keiner zu ADR-0002 (dort ist Laufzeitprüfung des Parsers vorgesehen, „vollständige Schema-Prüfung in der Prüfkette“); die Regelparität (AK-9) ergänzt die ADR-Aussage.
- Arbeitsweise (Lehre Release 1): Vorschau: Branch-Vorschau mit absichtlich ungültigem Katalog (nur auf der Vorschau, nie in `main`) und Beobachtung der Fehlermeldung auf dem iPhone; keine Oberflächenänderung, daher kurzer Handtest.
