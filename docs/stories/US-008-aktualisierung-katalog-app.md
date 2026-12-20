---
id: US-008
titel: Neuen Katalogstand und neue App-Version übernehmen
feature: F-03
prioritaet: soll
status: in-arbeit
nfr: [NFR-03, NFR-07, NFR-09, NFR-10, NFR-13]
---

# US-008: Neuen Katalogstand und neue App-Version übernehmen

**Als** Facharbeiter **möchte ich** mitbekommen, wenn ein neuer Katalogstand oder eine neue App-Version bereitsteht, und selbst bestimmen, wann ich wechsle, **damit** mir mitten in der Arbeit nicht die Liste unter den Fingern weggetauscht wird.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** ein neuer Katalogstand wurde im Hintergrund gespeichert (US-006 AK-7), **wenn** ich die App das nächste Mal öffne, **dann** zeigt sie den neuen Stand (Liste, Details, Katalogstand).
- **AK-2:** **Gegeben** ein neuer Katalogstand wurde während meiner Sitzung gespeichert, **wenn** ich die Übersicht ansehe, **dann** erscheint ein Hinweis „Neuer Katalogstand verfügbar“ mit der Schaltfläche „Jetzt anzeigen“; ohne meine Aktion ändern sich Liste, Suche, Filter und Scrollposition nicht.
- **AK-3:** **Gegeben** der Hinweis aus AK-2 ist sichtbar, **wenn** ich „Jetzt anzeigen“ wähle, **dann** erscheint der neue Stand ohne Neuladen der Seite, der Hinweis verschwindet und die Suche bleibt erhalten; ein gesetzter Filterwert, den der neue Katalog nicht mehr enthält, wird zurückgesetzt.
- **AK-4:** **Gegeben** ich habe eine Detailansicht offen und der neue Stand enthält diesen Werkstoff nicht mehr, **wenn** ich den neuen Stand übernehme, **dann** erscheint „Werkstoff nicht gefunden“ mit Schaltfläche zur Übersicht (US-003 AK-8).
- **AK-5:** **Gegeben** die Übersicht mit Netz, **wenn** ich „Auf Aktualisierung prüfen“ wähle, **dann** wird der Server abgefragt und das Ergebnis für VoiceOver angesagt: „Katalog ist aktuell“, „Neuer Katalogstand verfügbar“ oder „Keine Verbindung“; die Prüfung endet spätestens nach 10 s (NFR-10).
- **AK-6:** **Gegeben** die Prüfung nach AK-5 liefert einen ungültigen oder unvollständigen Katalog, **wenn** die Prüfung endet, **dann** bleibt der gespeicherte Stand unverändert, und die Meldung nennt einen Fehler beim Aktualisieren mit „Erneut versuchen“ (NFR-13).
- **AK-7:** **Gegeben** eine neue App-Version steht bereit, **wenn** ich in der App bin, **dann** erscheint ein Hinweis „Neue Version verfügbar“ mit der Schaltfläche „Jetzt neu laden“; die App lädt nicht von selbst neu, solange ich arbeite.
- **AK-8:** **Gegeben** der Hinweis aus AK-7, **wenn** ich „Jetzt neu laden“ wähle, **dann** startet die neue Version, die Sprachwahl bleibt erhalten (US-004 AK-7), und der Hinweis ist weg.
- **AK-9:** **Gegeben** eine neue App-Version steht bereit und ich ignoriere den Hinweis, **wenn** ich die App vollständig beende und neu öffne, **dann** läuft die neue Version.
- **AK-10:** **Gegeben** die Hinweise und Schaltflächen, **wenn** sie angezeigt werden, **dann** sind sie in Deutsch und Französisch vorhanden (US-004 AK-6, NFR-09), mindestens 44 × 44 CSS-Pixel groß, mit VoiceOver bedienbar und kontrastreich in beiden Modi (NFR-03, NFR-07); sie verdecken keine Bedienelemente und erzeugen bei 320 px und Textgröße 200 % kein horizontales Scrollen.
- **AK-11:** **Gegeben** der Katalog lädt, ist nicht ladbar oder leer, **wenn** die jeweilige Ansicht erscheint, **dann** erscheinen die Hinweise aus AK-2 und AK-7 dort nicht.

## Hinweise / offene Fragen
- Entscheidung PO (2026-12-09): Die ergänzten Randfall-AK (AK-3, AK-4, AK-6, AK-9, AK-11) und NFR-13 sind bestätigt.
- INVEST: Größe M; setzt US-006 voraus; unabhängig von US-007. Der Hinweis in AK-5 nutzt den Offline-Status aus US-007 nicht zwingend, kann aber dieselbe Statuszeile verwenden.
- Entscheidung PO (2026-12-09): Neue App-Version: Hinweis „Neue Version verfügbar“ mit Schaltfläche; die neue Version läuft spätestens beim nächsten vollständigen Neustart; kein erzwungenes Neuladen.
- Entscheidung PO (2026-12-09): Katalogstand: Hintergrundprüfung, Übernahme beim nächsten Öffnen oder per Hinweis „Jetzt anzeigen“, manuelle Prüfung möglich (Konzept aus US-006).
- Hinweis: Auf iOS wird eine neue Service-Worker-Version erst aktiv, wenn keine App-Instanz der alten mehr offen ist; AK-9 ist deshalb im Handtest zu prüfen (App im Umschalter wegwischen, erneut öffnen).
- Arbeitsweise (Lehre Release 1): Vorschau: Katalog bzw. App-Version auf dem Branch ändern und die Hinweise auf dem iPhone beobachten; Handtest: Hinweis erscheint, Sitzung bleibt unverändert, Wechsel per Schaltfläche, Wechsel durch Neustart.
