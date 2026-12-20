---
id: US-002
titel: Werkstoffe suchen und filtern
feature: F-01
prioritaet: muss
status: in-arbeit
nfr: [NFR-03, NFR-06, NFR-07]
release: "0.1.0 (2026-12-09)"
aenderung: "Release 2 (Entscheidung PO, 2026-12-10): AK-12 bis AK-15"
---

# US-002: Werkstoffe suchen und filtern

**Als** Facharbeiter **möchte ich** in der Übersicht nach einem Werkstoff suchen und die Liste filtern, **damit** ich einen bestimmten Werkstoff schnell finde (Zeitvorgabe: NFR-06).

## Akzeptanzkriterien
- **AK-1:** **Gegeben** die Übersicht, **wenn** ich einen Suchbegriff eingebe, **dann** zeigt die Liste nur Werkstoffe, deren Werkstoffnummer, Kurzname oder Vergleichsbezeichnung den Begriff als Teilzeichenfolge enthält. Ausnahme: Begriffe in der Schreibweise einer Werkstoffnummer (AK-12; Änderung Release 2).
- **AK-2:** **Gegeben** die Suche, **wenn** ich Groß-/Kleinschreibung, Leerzeichen, Punkte oder Bindestriche anders schreibe (z. B. `14301` statt `1.4301`, `x5crni1810` statt `X5CrNi18-10`), **dann** liefert die Suche dieselben Treffer wie die genormte Schreibweise; diese vier Unterschiede werden beim Vergleich ignoriert. Ausnahme: Ein Begriff mit Punkt in der Schreibweise einer Werkstoffnummer wird nach AK-12 behandelt und liefert deshalb nicht zwingend dieselben Treffer wie derselbe Begriff ohne Punkt (Änderung Release 2).
- **AK-3:** **Gegeben** die Übersicht, **wenn** ich eine Werkstoffgruppe als Filter wähle, **dann** zeigt die Liste nur Werkstoffe dieser Gruppe.
- **AK-4:** **Gegeben** die Übersicht, **wenn** ich ein Legierungselement als Filter wähle, **dann** zeigt die Liste nur Werkstoffe, bei denen dieses Element in der Elementtabelle des Katalogs aufgeführt ist.
- **AK-5:** **Gegeben** Suche und Filter sind gesetzt, **wenn** die Liste aktualisiert wird, **dann** zeigt sie nur Werkstoffe, die alle gesetzten Bedingungen erfüllen (UND-Verknüpfung).
- **AK-6:** **Gegeben** kein Werkstoff passt, **wenn** die Liste aktualisiert wird, **dann** sehe ich den Hinweis „Keine Treffer“ und eine Schaltfläche, die Suche und Filter mit einer Aktion zurücksetzt; danach erscheint die vollständige Liste.
- **AK-7:** **Gegeben** Suche oder Filter ändern die Trefferliste, **wenn** die Liste aktualisiert ist, **dann** enthält eine Live-Region (`aria-live`) die Anzahl der Treffer, die VoiceOver ansagt (auch bei 0 Treffern).
- **AK-8:** **Gegeben** das Suchfeld ist leer oder enthält nur Leerzeichen, **wenn** ich die Übersicht ansehe, **dann** wird nicht nach dem Suchbegriff eingeschränkt (alle Werkstoffe, vorbehaltlich gesetzter Filter).
- **AK-9:** **Gegeben** Suche oder Filter sind gesetzt, **wenn** ich das Suchfeld leere bzw. die Filter einzeln zurücknehme, **dann** wird die Liste entsprechend wieder erweitert.
- **AK-10:** **Gegeben** die Übersicht, **wenn** ich Suchfeld und Filter bediene, **dann** aktualisiert sich die Liste ohne Seitenwechsel, die Bedienelemente sind mindestens 44 × 44 CSS-Pixel groß und haben sichtbare Beschriftungen (WCAG 2.2 AA).
- **AK-11:** **Gegeben** die Filterauswahl für Werkstoffgruppe und Legierungselement, **dann** bietet sie nur Werte an, die im Katalog vorkommen, und zeigt sie in der gewählten Sprache (US-004).
- **AK-12:** **Gegeben** die Übersicht, **wenn** ich einen Suchbegriff eingebe, der nach Entfernen führender und nachgestellter Leerzeichen mit einer Ziffer beginnt, nur aus Ziffern, Punkten und Leerzeichen besteht und mindestens einen Punkt enthält (z. B. `1.4`, `1.43`, `1.4301`, `1.4 301`), **dann** zeigt die Liste nur Werkstoffe, deren Werkstoffnummer nach der Normalisierung aus AK-2 mit dem normalisierten Begriff **beginnt**; Kurzname und Vergleichsbezeichnungen werden dabei nicht durchsucht (Beispiel: `1.4` zeigt 1.4301, aber nicht 1.7225 / 42CrMo4). (Änderung Release 2, Entscheidung PO, 2026-12-10)
- **AK-13:** **Gegeben** ein Suchbegriff ohne Punkt, **wenn** ich ihn eingebe (z. B. `14301`, `4140`, `14`), **dann** gilt unverändert AK-1/AK-2: Teilzeichenfolge in Werkstoffnummer, Kurzname und Vergleichsbezeichnung (Beispiel: `4140` findet 1.7225 über AISI 4140). (Änderung Release 2, Entscheidung PO, 2026-12-10)
- **AK-14:** **Gegeben** ein Suchbegriff mit Punkt, der nicht der Form aus AK-12 entspricht (Punkt am Anfang wie `.43`, Buchstaben wie `x5.crni`, nur Punkte wie `.`), **wenn** ich ihn eingebe, **dann** gilt er nicht als Werkstoffnummer und wird nach AK-1/AK-2 (bzw. AK-8, wenn nach der Normalisierung nichts übrig bleibt) behandelt. (bestätigt durch PO, 2026-12-10)
- **AK-15:** **Gegeben** ein Suchbegriff nach AK-12 und gesetzte Filter (Gruppe, Element, Normsystem nach US-010), **wenn** die Liste aktualisiert wird, **dann** gilt AK-5 (UND-Verknüpfung), die Live-Region nennt die tatsächliche Trefferzahl (AK-7), und bei keinem Treffer (z. B. `1.9`) erscheinen „Keine Treffer“ und die Zurücksetzen-Schaltfläche (AK-6). (bestätigt durch PO, 2026-12-10)

## Hinweise / offene Fragen
- Abhängigkeit: US-002 baut auf der Liste aus US-001 auf.
- Entscheidung PO (2026-12-09): Suche über Werkstoffnummer, Kurzname und Vergleichsbezeichnungen; ignoriert werden Groß-/Kleinschreibung, Leerzeichen, Punkte und Bindestriche. Elementfilter: ein Element, „enthält“. Mindestgehalt und Mehrfachauswahl sind spätere Erweiterungen. Alle ergänzten AK sind bestätigt.
- Entscheidung PO (2026-12-10, Handtest iPhone, Variante A): Die Suche „1.4“ zeigte auch 1.7225 (42CrMo4), weil „14“ in AISI „4140“ steckt. Enthält der Begriff einen Punkt (Schreibweise einer Werkstoffnummer), wird nur in den Werkstoffnummern gesucht, vom Anfang her (AK-12). Ohne Punkt bleibt alles wie bisher (AK-13).
- Führung der Änderung: Die Story war mit 0.1.0 released; für die Änderung gilt Status `in-arbeit` (Änderung Release 2), bis AK-12 bis AK-15 umgesetzt, getestet und freigegeben sind. AK-1 bis AK-11 und ihre Tests bleiben gültig; AK-1/AK-2 nennen nur die Ausnahme nach AK-12.
- Folgen (festgelegt, siehe AK-12): Das Präfix wird auf den normalisierten Werten verglichen, daher findet `1.4` auch eine Nummer „1.4xxx“, aber auch `11.4` eine „1.14xx“ (kein Fehler, da es keine Werkstoffnummern mit zweistelliger Vorkommastelle gibt). Aluminiumnummern („EN AW-6082“) enthalten weder Punkt noch beginnen sie mit Ziffern; sie werden über Begriffe ohne Punkt (`6082`, `aw6082`) gefunden, nicht über Begriffe mit Punkt. Im Demokatalog enthalten Kurznamen und Vergleichsbezeichnungen keine Punkte, es geht also keine Auffindbarkeit verloren.
- Der Normsystem-Filter (US-010) ist ein Filter nach AK-5; er wirkt unabhängig vom Suchbegriff.
- Bestehender Test `src/domain/search.test.ts` (AK-1, `number.slice(1, 4)` = `.43`) bleibt nach AK-14 grün.
- Entscheidung PO (2026-12-10): AK-14, AK-15 und die Folge für Aluminiumnummern (`1.050` findet „EN AW-1050A“ nicht mehr) bestätigt.
