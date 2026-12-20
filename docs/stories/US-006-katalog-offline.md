---
id: US-006
titel: Katalog offline verfügbar
feature: F-03
prioritaet: muss
status: in-arbeit
nfr: [NFR-05, NFR-08, NFR-10, NFR-12, NFR-13]
---

# US-006: Katalog offline verfügbar

**Als** Facharbeiter **möchte ich** den zuletzt geladenen Katalog auch ohne Netz nutzen, **damit** Suche, Filter und Details in der Halle genauso funktionieren wie im Büro.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** ein gültiger Katalog wurde mit Netz geladen, **wenn** ich die App ohne Netz öffne, **dann** zeigt die Übersicht denselben Katalog (gleiche Anzahl Werkstoffe wie zuvor) ohne Fehlermeldung, die Liste ist in höchstens 3 s sichtbar (NFR-12).
- **AK-2:** **Gegeben** die App ist ohne Netz geöffnet, **wenn** ich suche und filtere (Suchbegriff, Werkstoffgruppe, Legierungselement), **dann** verhalten sich Suche und Filter wie online (US-002).
- **AK-3:** **Gegeben** die App ist ohne Netz, **wenn** ich eine Detail-Adresse direkt öffne oder einen Eintrag antippe, **dann** erscheint die Detailansicht mit Metadaten, Elementtabelle und Datenquelle (US-003 AK-1, AK-2, AK-5, AK-7).
- **AK-4:** **Gegeben** die App ist ohne Netz, **wenn** ich die Sprache umstelle, **dann** wechseln alle Texte einschließlich Katalogtexten ohne Netz (US-004 AK-2).
- **AK-5:** **Gegeben** noch kein Katalog wurde gespeichert (erster Start ohne Netz oder Speicher vom System geleert), **wenn** ich die App öffne, **dann** erscheint innerhalb von 10 s die Fehlermeldung mit „Erneut versuchen“ (US-001 AK-5, NFR-10), keine leere Liste.
- **AK-6:** **Gegeben** ein gespeicherter Stand liegt vor und das Netz ist langsam oder hängt, **wenn** ich die App öffne, **dann** erscheint die Liste in höchstens 3 s, ohne auf die Antwort des Netzes zu warten.
- **AK-7:** **Gegeben** ein gespeicherter Stand liegt vor und der Server liefert einen Katalog mit abweichendem Inhalt, **wenn** ich die App mit Netz öffne, **dann** wird der neue Katalog im Hintergrund geladen, geprüft (US-015) und gespeichert, ohne dass sich Liste, Suche, Filter oder Scrollposition der laufenden Sitzung ändern; der neue Stand gilt ab dem nächsten Öffnen (Anzeige und manuelle Übernahme: US-008).
- **AK-8:** **Gegeben** das Laden des neuen Katalogs scheitert oder liefert Ungültiges (Netzabbruch mitten im Laden, HTTP-Fehler, Formatfehler, unbekannte Schema-Hauptversion), **wenn** ich die App nutze, **dann** bleibt der gespeicherte Stand unverändert und unversehrt, es erscheint keine Fehlermeldung (NFR-13).
- **AK-9:** **Gegeben** der Katalog des Servers hat denselben Inhalt wie der gespeicherte, **wenn** ich die App mit Netz öffne, **dann** wird nichts neu gespeichert und nichts angezeigt.
- **AK-10:** **Gegeben** der Speicher ist gesperrt, voll oder vom System gelöscht, **wenn** ich die App mit Netz öffne, **dann** arbeitet sie wie in Release 1 (Katalog direkt vom Server) ohne Fehlermeldung.
- **AK-11:** **Gegeben** der gespeicherte Katalog ist beschädigt oder hat eine Schema-Hauptversion, die diese App-Version nicht kennt, **wenn** ich die App öffne, **dann** wird er verworfen und der Katalog nach den Regeln von US-001 geladen (mit Netz: Liste; ohne Netz: Fehlermeldung nach AK-5).
- **AK-12:** **Gegeben** ein Katalog ist gespeichert, **wenn** die Größenprüfung der Prüfkette läuft, **dann** bleibt das Größenbudget aus NFR-05 eingehalten und der gespeicherte Umfang entspricht höchstens den ausgelieferten Dateien (NFR-12).

## Hinweise / offene Fragen
- Entscheidung PO (2026-12-09): Die ergänzten Randfall-AK (AK-5, AK-6, AK-8 bis AK-11) sowie NFR-12 und NFR-13 sind bestätigt; die Arbeitsweise-Gates gelten.
- INVEST: abhängig von US-005 (Service Worker) und US-015 (Prüfung vor dem Speichern), danach eigenständig; Größe M (obere Grenze; ließe sich bei Bedarf in „offline lesen“ AK-1 bis AK-6, AK-10, AK-12 und „Hintergrundaktualisierung“ AK-7 bis AK-9, AK-11 teilen).
- Entscheidung PO (2026-12-09): Der Katalog ist von der App-Version getrennt. Der gespeicherte Stand erscheint sofort, im Hintergrund wird bei jedem Öffnen mit Netz auf einen neuen Stand geprüft; der neue Stand gilt beim nächsten Öffnen oder per „Jetzt anzeigen“ (US-008). Der Server-Stand ist maßgeblich, auch wenn eine Lieferung zurückgenommen wird.
- Hinweis: Erkennung eines neuen Stands über den Inhalt (nicht nur über `catalogVersion`), weil mehrere Lieferungen am selben Tag vorkommen können (Beispiel: Neulieferung am 2026-12-09). Umsetzung entscheidet der Architekt.
- Widerspruch/Anpassung: Tests zu US-001 AK-5/AK-7 und US-003 AK-9 simulieren künftig ausdrücklich „kein gespeicherter Stand“; Handtest-Punkte 1.8 und 2.6 in `docs/manual/handtest-iphone.md` sind zu ändern (mit gespeichertem Stand erscheint die Liste, ohne Stand die Fehlermeldung).
- iOS kann gespeicherte Daten einer Web-App bei Speichermangel oder längerer Nichtnutzung entfernen; das Verhalten ist im Handtest zu beobachten und ist durch AK-5 und AK-10 abgesichert. Eine Zusage „bleibt für immer gespeichert“ gibt es nicht.
- Arbeitsweise (Lehre Release 1): Vorschau und Handtest früh: Katalog mit Netz laden, Flugmodus, App neu starten (Safari und Homescreen), Suche/Filter/Detail im Flugmodus; Katalogänderung auf der Vorschau-Adresse einspielen und Hintergrundaktualisierung beobachten. Mobilfunk mit schwachem Empfang (AK-6) prüfen.
