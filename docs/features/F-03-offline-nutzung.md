---
id: F-03
titel: Offline-Nutzung
stories: [US-005, US-006, US-007, US-008, US-020]
---

# F-03: Offline-Nutzung

## Beschreibung
Die App ist auch ohne Netz benutzbar, z. B. in Hallen ohne Empfang: Nach dem ersten Öffnen mit Netz startet sie ohne Verbindung, zeigt den zuletzt gespeicherten Katalog und alle Funktionen von F-01 und F-02. Neue Katalogstände und neue App-Versionen kommen auf das Gerät, sobald wieder Netz da ist, und werden für den Nutzer nachvollziehbar angezeigt (Katalogstand, Offline-Status).

## Nutzen
Der Facharbeiter kann sich auf die App verlassen, auch wenn am Einsatzort kein oder nur schwacher Empfang herrscht. Er sieht, welchen Katalogstand er gerade nutzt.

## Abgrenzung
- Kein eigener Server, keine Konten in der App, keine personenbezogenen Daten in der App; es werden nur die ausgelieferten App-Dateien und der Katalog auf dem Gerät gespeichert. Der Zugang ist durch einen vorgeschalteten Zugangsschutz des Betreibers (Einmal-PIN per E-Mail, ADR-0012) auf eingeladene Personen beschränkt; er bleibt auch nach der Präsentation bestehen. Dessen Verarbeitung von E-Mail-Adressen und Zugriffsdaten liegt beim Hoster, nicht in der App (Entscheidung PO, 2026-12-21).
- Kein Hintergrund-Abgleich bei geschlossener App (iOS bietet das für Web-Apps nicht zuverlässig); Aktualisierung erfolgt beim Öffnen oder auf Wunsch.
- Keine Änderung am Katalogformat (Schema v1 bleibt); der große, redaktionell gepflegte Katalog mit echten Normdaten bleibt „später“.
- Gerätefunktionen (Kamera, Push), Sprachsteuerung und weitere Sprachen bleiben „später“ (siehe `docs/vision.md`).

## Stories und Reihenfolge
1. US-005 Gerüst: App-Oberfläche offline startbar (Service Worker, App-Shell) – Größe M
2. US-006 Katalog offline verfügbar (speichern, offline nutzen, im Hintergrund prüfen) – Größe M
3. US-007 Anzeige von Katalogstand und Offline-Status – Größe S
4. US-008 Neuen Katalogstand und neue App-Version übernehmen – Größe M
5. US-020 Anmeldung nötig erkennen (abgelaufene Anmeldung beim Zugangsschutz nach ADR-0012 erkennen, statt „Offline“ „Anmeldung nötig“ zeigen) – Größe S bis M; setzt US-006 und US-008 voraus; Release 2 soll erst danach in Produktion (Entscheidung PO offen)

US-006 setzt US-005 und die Laufzeitprüfung aus US-015 voraus (nur geprüfte Stände werden gespeichert). US-007 und US-008 sind danach unabhängig voneinander lieferbar.

## Auswirkungen auf Architektur (nur benannt, nicht entschieden)
- Neues ADR nötig: Offline-Strategie und Aktualisierung (Service Worker, Cache-Strategie je Dateiart, Update-Ablauf). Es konkretisiert bzw. ersetzt die Aussage „Offline später per Service Worker“ in ADR-0005 und „kein Service Worker in Release 1“ in ADR-0001.
- ADR-0002: Der Offline-Cache ist eine weitere Implementierung von `CatalogRepository`; die Konsequenzen-Aussage der ADR deckt das bereits ab, die Details (Speicherort, Prüfung vor Ablage) gehören in das neue ADR.
- ADR-0008 und `public/_headers`: Service-Worker-Datei ohne Zwischenspeicherung ausliefern, CSP für Worker prüfen.
- ADR-0006 und Prüfkette: Offline-E2E-Tests (Netz blockiert) in Chromium und WebKit; Größenprüfung (Stufe 40) schließt den Service Worker ein. Unterstützung von Service Workern im Playwright-WebKit ist vom Architekten vorab zu klären.
- arc42: Randbedingung „nur online“, Kontextabgrenzung, Laufzeitsicht 6.1 und das Risiko „Ohne Service Worker kein Offline“ sind nachzuführen.
- Neue Abhängigkeit (z. B. Workbox) nur mit Begründung im Plan; Abweichung vom Tech-Radar nur per ADR.

## Arbeitsweise (Lehren aus Release 1)
Jede Story dieses Features wird früh in einer Vorschau (Cloudflare Pages, Branch-Vorschau) und per iPhone-Handtest geprüft, nicht erst am Ende; Offline-Verhalten lässt sich nur auf einem echten Gerät belastbar prüfen. Siehe `docs/quality-goals.md`, Abschnitt „Arbeitsweise-Gates“.
