---
id: US-005
titel: Offline-Gerüst – App startet ohne Netz
feature: F-03
prioritaet: muss
status: released
nfr: [NFR-05, NFR-08, NFR-12]
---

# US-005: Offline-Gerüst – App startet ohne Netz

**Als** Facharbeiter **möchte ich** die App auch ohne Netz öffnen können, nachdem ich sie einmal mit Netz geöffnet habe, **damit** ich in Hallen ohne Empfang nicht vor einer Browser-Fehlerseite stehe.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** die App wurde mindestens einmal mit Netz geöffnet und ihr Service Worker ist aktiv, **wenn** ich die App ohne Netz öffne oder die Seite neu lade, **dann** erscheinen Kopfzeile und Sprachumschalter der App statt einer Browser-Fehlerseite. (Bis US-006 geliefert ist, folgt darunter die Fehlermeldung aus US-001 AK-5.)
- **AK-2:** **Gegeben** die App wurde einmal mit Netz geöffnet, **wenn** ich ohne Netz eine Detail-Adresse (`#/material/<id>`) direkt öffne (frisch gestartete Homescreen-App), **dann** lädt die App-Oberfläche und wertet die Adresse aus (US-003 AK-5).
- **AK-3:** **Gegeben** der Browser unterstützt keine Service Worker oder die Registrierung schlägt fehl (z. B. privater Modus, Speicher gesperrt), **wenn** ich die App mit Netz nutze, **dann** arbeitet sie wie in Release 1 und zeigt keine Fehlermeldung.
- **AK-4:** **Gegeben** eine neue App-Version wurde aktiviert, **wenn** die Aktivierung abgeschlossen ist, **dann** sind die gespeicherten Dateien früherer Versionen entfernt, sodass der Speicher nicht mit jeder Version wächst.
- **AK-5:** **Gegeben** noch kein Besuch (leerer Speicher), **wenn** ich die App über simuliertes 4G (1,6 Mbit/s, 150 ms) erstmals öffne, **dann** ist die Liste in höchstens 3 s sichtbar (NFR-05); der Service Worker verzögert das erste Laden nicht.
- **AK-6:** **Gegeben** der Produktions-Build, **wenn** die Größenprüfung läuft, **dann** liegt die Summe aller ausgelieferten Dateien einschließlich Service Worker komprimiert bei höchstens 500 KB (NFR-05).
- **AK-7:** **Gegeben** der Produktions-Build, **wenn** die Prüfkette läuft, **dann** weist `dist/_headers` die Service-Worker-Datei als nicht zwischenzuspeichern aus, die Content-Security-Policy erlaubt Worker vom eigenen Ursprung, und die Prüfung schlägt bei Abweichung fehl (Meta-CSP und Header bleiben gleichlaufend, ADR-0008).
- **AK-8:** **Gegeben** Anfragen an fremde Ursprünge oder mit anderer Methode als GET, **wenn** die App sie stellt, **dann** fängt der Service Worker sie nicht ab; nur Dateien des eigenen Ursprungs werden gespeichert.

## Hinweise / offene Fragen
- Entscheidung PO (2026-12-09): Die ergänzten Randfall-AK (AK-3, AK-4, AK-8) und NFR-12 sind bestätigt; die Arbeitsweise-Gates aus `docs/quality-goals.md` gelten.
- INVEST: unabhängig lieferbar (online verhält sich die App wie Release 1), wertvoll (Offline-Start), schätzbar, Größe M, testbar mit blockiertem Netz (Chromium und WebKit).
- Abhängigkeit: keine. US-006 baut darauf auf. Die Aktualisierung der App-Version für den Nutzer regelt US-008.
- Widerspruch/Anpassung: US-001 AK-5, US-003 AK-9 und NFR-10 gelten unverändert für den Fall „kein Netz und kein gespeicherter Stand“ (siehe US-006). Handtest-Punkt 2.6 in `docs/manual/handtest-iphone.md` („kein Offline-Betrieb in Release 1“) wird mit dieser Story überholt und ist anzupassen.
- Architektur: neues ADR zur Offline-Strategie nötig (siehe F-03); Entscheidung des Architekten, nicht der Story. Die Frage nach Playwright-WebKit und Service Workern ist vorab zu klären; fehlt die Unterstützung, wird der Nachweis für WebKit durch den iPhone-Handtest ersetzt und das im Plan benannt.
- Arbeitsweise (Lehre Release 1): Vorschau-Adresse (Branch-Vorschau) je Story-Branch; Handtest auf dem iPhone mit Safari und als Homescreen-App: 1) einmal mit Netz öffnen, 2) Flugmodus, 3) App beenden und neu starten, 4) Detail-Adresse im Flugmodus öffnen. WebKit-Tests lokal vor jedem Push.
- Datenschutz: Die App speichert keine personenbezogenen Daten (nur App-Dateien). Der vorgeschaltete Zugangsschutz (ADR-0012) verarbeitet E-Mail-Adressen beim Hoster; die Vision-Aussage „DSGVO nicht relevant“ wurde am 2026-12-21 entsprechend angepasst (Entscheidung PO, 2026-12-21, siehe NFR-04).
