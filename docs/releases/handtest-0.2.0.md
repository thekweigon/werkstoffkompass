# Handtest-Protokoll Release 0.2.0 (iPhone)

Checkliste: `docs/manual/handtest-iphone.md` · Prüfer: PO · Eingetragen vom Supervisor nach Angaben des PO

- Test-Installation: Vorschau https://<branch>.<projekt>.pages.dev
- Stand/Commit: 006b00c · Datum: 2026-12-10 · Gerät/iOS: iPhone (Version nicht angegeben)

Ergebnis je Punkt: ✅ in Ordnung · ❌ Fehler · ➖ nicht umgesetzt/nicht prüfbar · offen = noch nicht geprüft

## 1. Start im Browser und Katalog (US-001)

| # | Ergebnis | Kommentar |
|---|---|---|
| 1.1–1.7 | ✅ | |
| 1.8 | ✅ | Nach dem Löschen der Website-Daten schließt Safari Tab und Adresse. Beim erneuten Öffnen des Links im Flugmodus zeigt Safari seinen eigenen Hinweis auf den Flugmodus. Das ist erwartet: Ohne vorherigen Besuch ist nichts gespeichert, die App kann nicht starten. Die App-Meldung „Erneut versuchen“ erscheint nur, wenn die App gespeichert ist, der Katalog aber nicht. Das deckt der automatische Test ab. Prüfpunkt wird an das Offline-Verhalten angepasst. |
| 1.9 | offen | Ersatzprüfung: Flugmodus aus, Link erneut öffnen → Liste erscheint |
| 1.10 | ✅ | |

## 2. Homescreen-App

| # | Ergebnis | Kommentar |
|---|---|---|
| 2.1–2.5 | ✅ | |
| 2.6 | ✅ | Der Katalog bleibt im Flugmodus vorhanden. Das ist das gewünschte Offline-Verhalten (US-005, US-006). Die Home-Bildschirm-App hat unter iOS einen eigenen Speicher, „Website-Daten löschen“ in Safari leert ihn nicht. Prüfpunkt wird angepasst. |

## 3. VoiceOver

| # | Ergebnis | Kommentar |
|---|---|---|
| 3.x | ➖ | Entscheidung PO (2026-12-10): Die VoiceOver-Prüfungen (Abschnitte 3 und 15) macht der PO nach dem Release mit der fertigen Version. Befunde daraus kommen als Korrektur in ein Folge-Release. |

## 4. Dunkelmodus

| # | Ergebnis | Kommentar |
|---|---|---|
| 4.x | ✅ | alle Punkte in Ordnung |

## 5. Französisch

| # | Ergebnis | Kommentar |
|---|---|---|
| 5.x | offen | Vom PO verschoben (2026-12-10). |

## 6. Suche und Details (US-002, US-003)

| # | Ergebnis | Kommentar |
|---|---|---|
| 6.1–6.6, 6.8 | ✅ | |
| 6.7 | ❌ | Gehalt min.–max. mit je zwei Nachkommastellen (z. B. „0,15 – 0,25“) bricht um, obwohl die Zeile Platz hätte. Ursache: feste Spaltenbreiten, die Symbolspalte ist mit 28 % zu breit, die Gehaltsspalte zu schmal. Wird korrigiert (US-003). **Nachtest 2026-12-12 auf der Vorschau 7d0700c: ✅** (C22 „0,17 – 0,24“ und 16MnCr5 „0,14 – 0,19“ einzeilig). |
| 6.3/Suche | Frage | Suche „1.4“ zeigt auch 1.7225 (42CrMo4). Ursache: Die Suche findet laut US-002/AK-1 und AK-2 auch Vergleichsbezeichnungen, Punkte werden ignoriert. „1.4“ wird zu „14“ und steckt in AISI „4140“. Das entspricht der Spezifikation, ist aber überraschend. Entscheidung PO (2026-12-10): Variante A. Ein Suchbegriff mit Punkt sucht nur in Werkstoffnummern, vom Anfang her; ohne Punkt bleibt die Suche wie bisher. Umsetzung als Änderung an US-002 in Release 2. **Nachtest 2026-12-12 auf der Vorschau 7d0700c: ✅** („1.4“ 14 Treffer ohne 1.7225; „14“ findet 1.7225; „1.9“ keine Treffer mit Zurücksetzen; „1.4“ + AISI UND-verknüpft). |
| 6.9 | ✅ | In Safari über Direktlink `#/material/1.4301` geprüft (in der Home-Bildschirm-App ist keine Adresse sichtbar) |
| 6.10 | ✅ | In Safari über Direktlink `#/material/9.9999` geprüft |

## 7. Allgemeiner Eindruck

| # | Ergebnis | Kommentar |
|---|---|---|
| 7.x | ✅ | |

## 8. Release 2, Schritt 1 (US-014, US-017)

| # | Ergebnis | Kommentar |
|---|---|---|
| 8.x (außer 8.5, 8.8) | ✅ | |
| 8.5 | ➖ | übersprungen (VoiceOver, nach dem Release, Entscheidung PO) |
| 8.8 | ➖ | Vom PO übersprungen. |

## 9. Release 2: Offline (US-005, US-006)

| # | Ergebnis | Kommentar |
|---|---|---|
| 9.x | ✅ | |

## 10. bis 12. Neue Stände (US-008)

Pausiert (Entscheidung PO, 2026-12-10, Variante A). Seit dem Abend des 2026-12-10 liefert Cloudflare keine neuen Stände mehr aus. Ursache: Die Git-Anbindung von Cloudflare Pages war ausgefallen (die Cloudflare-App ließ sich bei GitHub nicht autorisieren). Fortsetzung, sobald die Anbindung wieder funktioniert.


### Teilergebnis Abschnitt 10 (2026-12-12, Vorschau mit Test-Katalog 8505206, Safari)

Test-Katalog: Katalogstand 2026-12-10, Werkstoff 1.4462 entfernt (einziger Werkstoff mit UNS-Bezeichnung).

| # | Ergebnis | Kommentar |
|---|---|---|
| 10.1 | ✅ | Suche „1.4“, Normsystem UNS |
| 10.2 | ✅ | |
| 10.3 | ✅ | Filter UNS zurückgesetzt |
| 10.4 | ✅ | Nachgeholt mit Schritt B (3c4b3f8, Katalog 2026-12-11 ohne C22/1.0402): Detailseite C22 offen, „Jetzt anzeigen“ → „Werkstoff nicht gefunden“ mit „Zur Übersicht“ |
| 10.5 | ✅ | 2026-12-14: erneute Auslieferung von Schritt B (3c4b3f8) auf offene Seite mit Stand C; Hinweise ignoriert, Safari weggewischt und neu geöffnet → Katalogstand 2026-12-11 ohne Hinweis |
| 10.6 | ➖ | Übersprungen (Lade-, Fehler- und Leerzustand von Hand kaum herstellbar; durch E2E-Tests abgedeckt) |

### Teilergebnis Abschnitt 11 (2026-12-12, Schritt B 3c4b3f8 mit App-Markierung, Safari)

| # | Ergebnis | Kommentar |
|---|---|---|
| 11.1 | ✅ | Hinweis „Neue Version verfügbar“, kein selbstständiges Neuladen (zusammen mit „Neuer Katalogstand verfügbar“) |
| 11.2 | ✅ | Französisch bleibt nach „Jetzt neu laden“ |
| 11.3 | ✅ | 2026-12-14, wie 10.5: neue Version nach Wegwischen aktiv, ohne „Jetzt neu laden“ |
| 11.4 | ✅ | 2026-12-16, Vorschau 0.2.0-rc.1 (7a6c492): nach Löschen der Website-Daten kein „Neue Version verfügbar“ |
| 11.5 | ✅ | Katalog nach Aktualisierung offline vorhanden |

### Teilergebnis Abschnitt 12 (2026-12-12, Vorschau 7d0700c)

| # | Ergebnis | Kommentar |
|---|---|---|
| 12.1 | ✅ | |
| 12.2 | ✅ | |
| 12.3 | ✅ | 2026-12-14, nach erneuter Auslieferung von Schritt B: „Neuer Katalogstand verfügbar“ |

## 13. Statuszeile „Katalogstand“ (US-007)

Vorschau Stand 7d0700c, Safari, 2026-12-12.

| # | Ergebnis | Kommentar |
|---|---|---|
| 13.1 | ✅ | |
| 13.2 | ✅ | |
| 13.3 | ✅ | |
| 13.4 | ✅ | |
| 13.5 | ✅ | |
| 13.6 | ➖ | Übersprungen (Fehlerfall von Hand kaum herstellbar; durch E2E-Tests abgedeckt) |

## 14. Normsystem-Filter und Entsprechungen (US-010, US-009)

Vorschau Stand 7d0700c, Safari und Homescreen-App (14.4), 2026-12-12.

| # | Ergebnis | Kommentar |
|---|---|---|
| 14.1 | ✅ | |
| 14.2 | ✅ | |
| 14.3 | ✅ | |
| 14.4 | ✅ | |
| 14.5 | ✅ | |
| 14.6 | ✅ | |
| 14.7 | ✅ | |
| 14.8 | ✅ | |
| 14.9 | ✅ | |
| 14.10 | ✅ | |
| 14.11 | ✅ | |

## 15. VoiceOver

➖ Nach dem Release mit der fertigen Version (Entscheidung PO, 2026-12-10).

## 16. Darstellung (US-007, US-008, US-009, US-010)

Vorschau Stand 7d0700c, Safari, größte Textgröße bzw. Zoom 200 %, hell und dunkel, de und fr, 2026-12-12.

| # | Ergebnis | Kommentar |
|---|---|---|
| 16.1 | ✅ | |
| 16.2 | ✅ | |
| 16.3 | ✅ | |
| 16.4 | ✅ | |

## Release-Kandidat 0.2.0-rc.1 (2026-12-16)

- Auslieferung vom Mac des PO: Commit `7a6c4923e3eac18681dd61f2cfce63e1c0ffd670`, Hash-Adresse `<hash>`, Alias Vorschau. Build auf dem Mac identisch mit dem Linux-Build desselben Commits (`index-BsIHU4w3.js`, `index-DFb18g3H.css`); vollständige Prüfung unter Linux auf diesem Stand grün.
- Kurztest PO auf dem iPhone, alles ✅: Katalogstand 09.12.2026 und C22 wieder vorhanden (Test-Katalog B entfernt), 11.4, Suche mit Punkt, Entsprechungen, Flugmodus („Offline – gespeicherter Stand“), Französisch, Kompass-Symbol auf dem Home-Bildschirm nach der Ausnahme für `/icons/*` und `/manifest.webmanifest` (ADR-0012 H7).
- Abschnitt 18 (US-020 H8, inkl. 18.14 Befund F-2) am 2026-12-21 bestanden. Offen bleibt VoiceOver (Abschnitt 15), bewusst nach dem Release.

## 18. Anmeldung nötig (US-020, ADR-0012 H8) – 2026-12-21

Vorschau 0.2.0-rc.1 (Commit `7a6c492`), iPhone, Homescreen-App und Safari; Sitzung jeweils in Cloudflare Zero Trust widerrufen (wirkt für alle Anwendungen hinter dem Zugangsschutz).

| # | Ergebnis | Bemerkung |
|---|---|---|
| 18.1 | ✅ | „Anmeldung nötig – gespeicherter Stand“ mit „Anmelden“, nicht „Offline“ |
| 18.2 | ✅ | Suche, Filter, Detail nutzbar |
| 18.3 | ✅ | |
| 18.4 | ✅ | VoiceOver |
| 18.5 | ✅ | Anmeldung per Mail-Code, Rückkehr auf die Übersicht |
| 18.6 | ➖ | Beobachtung: Rückleitung **ohne** `?login` |
| 18.7 | ✅ | |
| 18.8 | ✅ | Vollbild bleibt |
| 18.9 | ✅ | |
| 18.10 | ✅ | |
| 18.11 | ✅ | |
| 18.12 | ✅ | |
| 18.13 | ✅ | Französisch |
| 18.14 | ✅ | Befund F-2 auf dem iPhone nicht reproduzierbar: Abbruch auf der Anmeldeseite führt zurück zur Liste mit Hinweis |

Ergebnis: Abschnitt 18 bestanden (PO, 2026-12-21). Offen bleibt nur VoiceOver Abschnitt 15 (nach dem Release, Entscheidung PO 2026-12-10).

## Produktion 0.2.0 (2026-12-21)

Auslieferung vom Mac des PO um 16:56 aus Tag `v0.2.0`, hinter Cloudflare Access. Prüfung PO am iPhone:

| Prüfpunkt | Ergebnis |
|---|---|
| Anmeldung, neue Version übernommen | ✅ |
| „Katalogstand“ und Filter „Normsystem“ sichtbar (Version 0.2.0 erkennbar) | ✅ |
| Suche „1.4“, Werkstoff mit Entsprechungen und Hinweis „Näherung ohne Gewähr“ | ✅ |
| Offline: Homescreen-App im Flugmodus zeigt „Offline – gespeicherter Stand“, Liste nutzbar | ✅ (im zweiten Durchgang nach erneutem Öffnen mit Netz) |
| Kompass-Symbol auf dem Home-Bildschirm | ✅ |

Ergebnis: Produktion 0.2.0 bestanden (PO, 2026-12-21).

## 17. Bekannte Grenze

Zur Kenntnis, kein Prüfpunkt.

## Befunde und Folgeaufgaben

- 6.7: Umbruch der Gehaltsangabe beheben (Spaltenbreiten der Elementtabelle). Behoben (US-003), Nachtest bestanden (2026-12-12).
- Suche mit Punkt nur in Werkstoffnummern (Entscheidung PO: Variante A), Änderung US-002. Umgesetzt, Nachtest bestanden (2026-12-12).

- Handtest-Liste anpassen: Die Punkte 1.8, 1.9 und 2.6 sollen das Offline-Verhalten beschreiben. Dabei soll stehen, dass die Home-Bildschirm-App einen eigenen Speicher hat.
