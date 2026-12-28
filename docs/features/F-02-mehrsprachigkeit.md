---
id: F-02
titel: Mehrsprachigkeit
stories: [US-004, US-012, US-013, US-022]
---

# F-02: Mehrsprachigkeit

## Beschreibung
Die Oberfläche und die übersetzbaren Katalogtexte stehen in mehreren Sprachen zur Verfügung. Deutsch ist die Quelle, Release 1 liefert zusätzlich Französisch.

## Nutzen
Facharbeiter in deutsch- und französischsprachigen Betrieben nutzen die App in ihrer Sprache.

## Abgrenzung
- Weitere Sprachen folgen später; die Struktur muss sie ohne Codeänderung aufnehmen können.
- Genormte Werkstoffbezeichnungen (Werkstoffnummer, Kurzname) werden nicht übersetzt.

## Release 2: fachliche Prüfung des Französischen
Die französischen Texte gelten intern als Beta, bis ein Mensch sie fachlich geprüft hat. Release 2 bereitet die Prüfung vor und setzt das Ergebnis um:
1. US-012 Prüfliste für die französischen Texte erzeugen – Größe S
2. US-013 Französisch nach Freigabe als geprüft führen, Beta-Vermerk entfernen – Größe S (setzt die Prüfung durch einen Menschen voraus)

Entscheidung PO (2026-12-09): Release 2 darf mit Status Beta erscheinen; der Beta-Vermerk entfällt in einer Folgeauslieferung nach der menschlichen Prüfung. Die Prüfliste wird erst erzeugt, wenn die Texte von Release 2 feststehen (Textstand eingefroren), damit die Prüfung nicht sofort durch neue Texte überholt ist. Weitere Sprachen bleiben „später“.

## Nach Release 2: Englisch
Auftrag PO (2026-12-26): Zur englischen Buchausgabe kommt Englisch als dritte Sprache hinzu (US-022), dazu die englische Fassung der Dokumente unter `docs/en/`.
