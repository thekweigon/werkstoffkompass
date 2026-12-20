---
id: US-012
titel: Prüfliste für die französischen Texte
feature: F-02
prioritaet: muss
status: in-arbeit
nfr: [NFR-09]
---

# US-012: Prüfliste für die französischen Texte

**Als** Product Owner **möchte ich** eine vollständige, geordnete Prüfliste aller französischen Texte mit ihrem deutschen Quelltext, **damit** ein Muttersprachler oder Fachprüfer sie fachlich prüfen kann und ich nachweisen kann, was geprüft wurde.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** die Textkataloge in Deutsch und Französisch, **wenn** das Skript zur Prüflisten-Erzeugung läuft, **dann** entsteht eine Markdown-Datei unter `docs/review/` mit einer Zeile je französischem Schlüssel: Namensraum, Schlüssel, deutscher Quelltext, französischer Text, Spalte „Ergebnis“ (leer; Auswahl „in Ordnung“ oder „Änderung“) und Spalte „Anmerkung“ (leer).
- **AK-2:** **Gegeben** die Prüfliste, **wenn** ich ihre Zeilen zähle, **dann** entspricht die Anzahl genau der Anzahl der Schlüssel aller französischen Namensräume einschließlich Katalogtexten (Werkstoffgruppen, Elementnamen); kein Schlüssel fehlt oder kommt doppelt vor (Erwartung aus den Textkatalogen abgeleitet, nicht fest kodiert).
- **AK-3:** **Gegeben** dieselben Textkataloge, **wenn** das Skript zweimal läuft, **dann** ist die Ausgabe byte-identisch (feste Reihenfolge: Namensraum, dann Reihenfolge der Schlüssel in der Datei; kein Zeitstempel im Inhalt außer dem übergebenen Stand).
- **AK-4:** **Gegeben** Texte mit Platzhaltern (`{name}`) oder Pluralformen (`_one`, `_other`), **wenn** sie in die Prüfliste übernommen werden, **dann** stehen Platzhalter unverändert und jede Pluralform in einer eigenen Zeile.
- **AK-5:** **Gegeben** die Prüfliste, **wenn** ich ihren Kopf lese, **dann** nennt er den Stand (Hash über alle französischen Texte und deutschen Quelltexte), die Anzahl der Zeilen, Hinweise zur Prüfung (Fachbegriffe der Metallverarbeitung, Rechtschreibung, Einheitlichkeit, Länge auf kleinen Bildschirmen) und den Hinweis, dass die Prüfung ein Mensch durchführt.
- **AK-6:** **Gegeben** eine bereits ausgefüllte Prüfliste mit gleichem Namen existiert, **wenn** das Skript erneut läuft, **dann** überschreibt es sie nicht, sondern schreibt unter einem Namen mit dem neuen Stand oder bricht mit Hinweis ab.
- **AK-7:** **Gegeben** in einer Sprache fehlen Schlüssel oder Texte sind leer, **wenn** das Skript läuft, **dann** bricht es mit Fehlercode ungleich 0 ab und nennt Namensraum und Schlüssel; es entsteht keine unvollständige Liste.
- **AK-8:** **Gegeben** ein Freigabe-Vermerk aus US-013 mit Stand liegt vor und seitdem wurden französische Texte hinzugefügt oder geändert, **wenn** das Skript im Modus „seit letzter Freigabe“ läuft, **dann** enthält die Liste nur diese Schlüssel; ohne Änderungen entsteht eine Liste ohne Zeilen mit entsprechendem Hinweis.

## Hinweise / offene Fragen
- INVEST: Größe S; unabhängig lieferbar (die Prüfung selbst macht ein Mensch, sie ist nicht Teil der Story); AK-8 setzt das Format des Vermerks aus US-013 voraus (gemeinsam abstimmen).
- Zeitpunkt: Die Prüfliste wird erst erzeugt, wenn die Texte von Release 2 feststehen (Textstand eingefroren), sonst ist die Prüfung schnell überholt; das Skript kann vorher lauffähig sein. Deshalb ist diese Story als letzte der Reihenfolge vorgesehen.
- Entscheidung PO (2026-12-09): Die Prüfliste wird nach Einfrieren der Release-2-Texte erzeugt. Release 2 darf mit Status Beta erscheinen; der Beta-Vermerk entfällt in einer Folgeauslieferung (US-013).
- Entscheidung PO (2026-12-09): Die ergänzten Randfall-AK (AK-6, AK-7) sind bestätigt.
- **Offen (PO), wird gegen Ende von Release 2 geklärt; blockiert die Umsetzung des Skripts nicht:** Wer prüft (Anforderung an den Prüfer, z. B. Muttersprachler mit Fachkenntnis) und ob die Prüfliste zusätzlich als Tabellendatei für Prüfer ohne GitHub nötig ist.
- Keine Namen von Prüfern in der Liste vorgegeben; im Vermerk (US-013) wird nur die Rolle genannt.
- Das Skript gehört in `scripts/`; Name und Ablage legt der Architekt im Plan fest. Es nutzt die vorhandene Bibliothek der Übersetzungsprüfung (`scripts/check.d/lib/i18n-check.mjs`) und ist vom Selbsttest der Prüfkette abgedeckt.
- Arbeitsweise (Lehre Release 1): Vorschau: Prüfliste lesbar auf dem Handy-Bildschirm des PO (Markdown-Tabelle); kein iPhone-Handtest der App nötig (keine Oberflächenänderung).
