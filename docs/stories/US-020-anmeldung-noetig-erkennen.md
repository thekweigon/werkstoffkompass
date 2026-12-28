---
id: US-020
titel: Anmeldung nötig erkennen
feature: F-03
prioritaet: muss
status: released
nfr: [NFR-03, NFR-07, NFR-08, NFR-09, NFR-10, NFR-12, NFR-13]
---

# US-020: Anmeldung nötig erkennen

**Als** eingeladene Person, die den Werkstoffkompass hinter dem Zugangsschutz nutzt (ADR-0012), **möchte ich**, dass die App eine abgelaufene Anmeldung erkennt und mich zur Anmeldung führt, **damit** ich nicht fälschlich „Offline“ sehe und weiterhin neue Katalogstände und App-Versionen bekomme.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** ein gespeicherter Katalog und die Anmeldung ist abgelaufen (der Server antwortet auf die Katalogabfrage mit einer Weiterleitung, z. B. auf die Anmeldeseite des Zugangsschutzes), **wenn** die App im Hintergrund oder über „Auf Aktualisierung prüfen“ (US-008 AK-5) prüft, **dann** zeigt die Übersicht in der Statuszeile den Hinweis „Anmeldung nötig“ mit der Schaltfläche „Anmelden“ statt „Offline“ oder „Keine Verbindung“; der Hinweis wird für VoiceOver höflich angesagt (`aria-live="polite"`, Fokus bleibt unverändert), und die Prüfung endet spätestens nach 10 s (NFR-10).
- **AK-2:** **Gegeben** ein gespeicherter Katalog, **wenn** der Server auf die Katalogabfrage mit Status 401 oder 403 oder mit einer HTML-Seite statt Katalogdaten antwortet, **dann** zeigt die App ebenfalls „Anmeldung nötig“ mit „Anmelden“ statt „Fehler beim Aktualisieren“ (damit ersetzt diese Story für diese Antwortarten US-008 AK-6; ein ungültiger Katalog im JSON-Format bleibt „Fehler beim Aktualisieren“).
- **AK-3:** **Gegeben** einer der Fälle aus AK-1 oder AK-2, **wenn** die Prüfung endet, **dann** bleibt der gespeicherte Katalog unverändert, und Liste, Suche, Filter und Details sind weiter nutzbar (NFR-12, NFR-13).
- **AK-4:** **Gegeben** kein gespeicherter Katalog und die Anmeldung ist abgelaufen, **wenn** ich die App öffne oder eine Detail-Adresse direkt aufrufe (US-003 AK-9), **dann** erscheint innerhalb von 10 s (NFR-10) statt „Keine Verbindung“ mit „Erneut versuchen“ (US-001 AK-5) die Meldung „Anmeldung nötig“ mit „Anmelden“.
- **AK-5:** **Gegeben** der Hinweis aus AK-1, AK-2 oder AK-4 und Netz vorhanden, **wenn** ich „Anmelden“ wähle, **dann** führt die App zur Anmeldeseite des Zugangsschutzes (die Navigation wird nicht vom Service Worker aus dem Speicher beantwortet), und nach erfolgreicher Anmeldung bin ich wieder in der App auf der Übersicht.
- **AK-6:** **Gegeben** ich habe mich nach AK-5 angemeldet, **wenn** die App danach prüft, **dann** übernimmt sie einen neuen Katalogstand bzw. meldet eine neue App-Version wie in US-008, und der Hinweis „Anmeldung nötig“ ist verschwunden.
- **AK-7:** **Gegeben** kein Netz (Flugmodus), **wenn** die App prüft, **dann** zeigt sie weiterhin „Offline“ und nicht „Anmeldung nötig“ (US-007 bleibt unverändert).
- **AK-8:** **Gegeben** der Hinweis und die Schaltfläche „Anmelden“, **wenn** sie angezeigt werden, **dann** sind sie in Deutsch und Französisch vorhanden (US-004 AK-6, NFR-09), mindestens 44 × 44 CSS-Pixel groß, kontrastreich in beiden Modi (NFR-03, NFR-07), und erzeugen bei 320 px und Textgröße 200 % kein horizontales Scrollen; Hinweis und Schaltfläche sind für Hilfstechnik zugänglich benannt (automatischer a11y-Test; VoiceOver im Handtest).
- **AK-9:** **Gegeben** der Hinweis „Anmeldung nötig“ ist sichtbar, **wenn** ich „Anmelden“ wähle und das Netz ist inzwischen weg, **dann** verlasse ich die App nicht, sondern sehe „Offline“ (US-007 AK-3), und der gespeicherte Stand bleibt nutzbar (statt einer Browser-Fehlerseite ohne Weg zurück in der Homescreen-App).

## Hinweise / offene Fragen
- Grundlage: ADR-0012 Abschnitt 3 (Story-Vorschlag, Verhalten heute) und Abschnitt 5 (Service Token). Anlass: Mit Service Worker (Release 2) läuft eine abgelaufene Anmeldung unbemerkt ab.
- Anlage beauftragt durch den PO am 2026-12-15. Entscheidung PO (2026-12-15): Release 2 (0.2.0) geht erst nach dieser Story in Produktion.
- Entscheidung PO (2026-12-15): Der Rauchtest mit Service Token ist als US-021 (F-05) ausgegliedert. „Anmelden“ ohne Netz: die App bleibt offen und zeigt „Offline“ (AK-9). 401/403 gelten wie in ADR-0012 als „Anmeldung nötig“.
- Sperre bis Montag 2026-12-21, 13:00 (Entscheidung PO 2026-12-15): keine Auslieferung an die Produktion, keine Änderung an Cloudflare. Ein Service Token wird erst danach angelegt; Umsetzung und Tests laufen lokal gegen den Testserver.
- Tests: Unit (Weiterleitung, 401/403, HTML 200 → „Anmeldung nötig“, gespeicherter Stand unverändert), E2E mit dem steuerbaren Testserver in Chromium und WebKit (302, 401, HTML 200; danach Wechsel auf gültigen Katalog für AK-6). Die Anmeldeseite selbst wird im Test durch eine Testseite des Testservers ersetzt.
- **Handtest H8 (ADR-0012), Abnahme durch den PO, nicht automatisierbar:** abgelaufene Sitzung simulieren, Homescreen-App mit Netz öffnen; „Anmeldung nötig“ erscheint, „Anmelden“ führt zur Anmeldung und zurück, danach ist der aktuelle Stand sichtbar; VoiceOver sagt den Hinweis an. Vor Abnahme zusätzlich H4 bis H7 aus ADR-0012 (Homescreen-App, Mail-Wechsel) beachten.
- **Abgleich mit anderen Stories (geprüft 2026-12-15):**
  - US-001 AK-5/AK-7, US-003 AK-9, US-006 AK-5: gelten unverändert für „Netz fehlt“; bei abgelaufener Anmeldung gilt AK-4 dieser Story.
  - US-006 AK-8 („keine Fehlermeldung“ bei fehlgeschlagener Hintergrundprüfung) und US-007 AK-3: „Anmeldung nötig“ ist ein Statushinweis wie „Offline“, keine Fehlermeldung; US-006 AK-8 wird dadurch nicht verletzt, soll aber beim Review darauf geprüft werden.
  - US-008 AK-6: gilt weiter für ungültige Katalogdaten, aber nicht mehr für 401/403/HTML (AK-2). US-008 AK-5 (Ansage „Katalog ist aktuell“ / „Neuer Katalogstand verfügbar“ / „Keine Verbindung“) kennt „Anmeldung nötig“ noch nicht; AK-1 dieser Story deckt die Ansage ab.
  - US-005/US-006: Der Service Worker beantwortet Navigationen aus dem Speicher (ADR-0009); AK-5 braucht eine Ausnahme dafür (Umsetzung: Architektur-Entscheidung des Entwicklers, ADR-0012 nennt `login.html` oder den Anmelde-Endpunkt des Zugangsschutzes).
  - US-018 AK-5/AK-6 (Rauchtest): nicht Teil dieser Story, siehe US-021.
  - Vision (Nicht-Ziel „Anmeldung“, „DSGVO nicht relevant“) und F-03-Abgrenzung („keine Konten, keine personenbezogenen Daten“): widersprechen dem Zugangsschutz in der Wortwahl. Entscheidung PO (2026-12-21): Der Zugangsschutz bleibt dauerhaft; Vision und F-03 sind angepasst (Anmeldung und Konten beziehen sich auf die App, DSGVO ist wegen E-Mail-Adressen beim Zugangsschutz relevant). Die App selbst bleibt ohne Konten. Datenschutz-Pflichten sind noch offen beim PO und blockieren diese Story nicht.
- **Nicht Teil der Story:** Eine Person, deren Adresse nicht auf der Liste steht, sieht die Fehlerseite des Zugangsschutzes; die App wird dann nie geladen und kann nichts anzeigen.
- INVEST: abhängig von US-006 und US-008 (Prüfung, Statuszeile) und ADR-0012; unabhängig lieferbar; schätzbar; testbar (Testserver). **Größe S bis M** (App-Teil in `src/catalog/`, `src/app/catalog/`, Service Worker); eine weitere Teilung ist nicht nötig.
- Abnahme 2026-12-15: alle AK durch Tests abgedeckt (Chromium und WebKit), Review ohne Blocker. Befund F-2 (nur Playwright-WebKit unter Linux: nach „Zurück“ von der fremden Anmeldeseite hängt IndexedDB im selben Tab; kein App-Fehler, Belege in `e2e/offline-us-020.spec.ts`) wird im Handtest 18.14 auf dem iPhone geprüft. Handtest H8 (Abschnitt 18) nach der Sperre ab 2026-12-21, 13:00.
- Handtest H8 (Abschnitt 18) auf dem iPhone bestanden am 2026-12-21 (PO). Befund F-2 (Punkt 18.14): auf dem iPhone nicht reproduzierbar; der Abbruch auf der Anmeldeseite führt zurück zur Liste mit Hinweis. F-2 bleibt damit eine Eigenheit von Playwright-WebKit unter Linux, kein App-Fehler.
