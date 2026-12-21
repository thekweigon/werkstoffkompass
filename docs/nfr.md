# Nicht-funktionale Anforderungen

Jede NFR muss **messbar** sein. Der Architekt leitet daraus Prüfungen in `scripts/check.d/` ab.

Entscheidung PO (2026-12-09): Die Vorlage-NFR NFR-01 (API-Antwortzeiten) entfällt, weil es keinen eigenen Server gibt. Die ID wird nicht neu vergeben. NFR-04 (Datenschutz) entfiel ebenfalls, gilt aber wieder ab 2026-12-21 (Entscheidung PO, 2026-12-21), weil der Zugangsschutz (ADR-0012) E-Mail-Adressen und Zugriffsdaten verarbeitet.

| ID | Kategorie | Anforderung | Messung / Nachweis |
|---|---|---|---|
| NFR-02 | Sicherheit | Keine bekannten Schwachstellen mit Schweregrad hoch/kritisch in Abhängigkeiten | Dependency-Scan in CI |
| NFR-03 | Barrierefreiheit | WCAG 2.2 AA für alle Oberflächen (einschließlich Seitentitel je Ansicht, 2.4.2, und Sprache von Textteilen, 3.1.2); Touch-Ziele mindestens 44 × 44 CSS-Pixel; Textkontrast mindestens 4,5:1 | automatischer a11y-Test (axe, u. a. `document-title`) + Review |
| NFR-04 | Datenschutz | Die App speichert und überträgt keine personenbezogenen Daten (kein Tracking, keine Analyse, keine Cookies der App, keine Fremd-Skripte). Personenbezogene Daten (E-Mail-Adressen der Eingeladenen, Zugriffsprotokolle) werden ausschließlich im Zugangsschutz des Hosters verarbeitet; der Umfang ist in der Datenschutzinformation beschrieben (Entscheidung PO, 2026-12-21). | Teilweise geprüft: Content-Security-Policy `default-src 'self'` (kein `connect-src` und kein `script-src` für fremde Hosts) in `vite.config.ts` und `public/_headers`; Stufe 40 (`scripts/check.d/40-build-size.sh`) prüft, dass Header-CSP und Meta-CSP übereinstimmen; Guard G2 (Stufe 15) beschränkt Netzwerkzugriffe auf `src/catalog/`; Guard G6 verbietet `eval`/`innerHTML`. Offen (Prüfung fehlt): Skript, das fremde Hosts in der CSP bzw. in `dist/` ausschließt, Prüfung auf Tracking-/Analyse-Abhängigkeiten, Prüfung „keine Cookies der App“, Handtest zur Datenschutzinformation. |
| NFR-05 | Effizienz / Ladezeit | Erstes Laden der App samt Katalog auf iPhone über simuliertes 4G (1,6 Mbit/s, 150 ms Latenz) in höchstens 3 s bis zur sichtbaren Liste; ausgelieferte Dateien (ab Release 2 einschließlich Service Worker) komprimiert höchstens 500 KB | Lighthouse in CI bzw. Größenprüfung in `scripts/check.d/` |
| NFR-06 | Effizienz / Reaktionszeit | Suche und Filter aktualisieren die Liste bei 60 Werkstoffen in höchstens 100 ms nach der Eingabe | Komponententest mit Zeitmessung |
| NFR-07 | Benutzbarkeit / Touch | Alle Bedienelemente mindestens 44 × 44 CSS-Pixel, Abstand mindestens 8 px | a11y-Test (Geometrieprüfung) |
| NFR-08 | Übertragbarkeit | Lauffähig auf iOS Safari in der aktuellen und vorherigen Hauptversion, als Homescreen-App und im Browser; Viewport 320–430 px | E2E-Test (WebKit, Viewport-Matrix) |
| NFR-09 | Benutzbarkeit / Sprache | Alle Oberflächentexte und Katalogtexte (Gruppen, Elementnamen) liegen in DE und FR vollständig vor; die französischen Texte gelten erst nach dokumentierter fachlicher Prüfung durch einen Menschen als geprüft (Status `released`, US-013) | Prüfskript für Schlüssel-Vollständigkeit (US-004 AK-6); Freigabe-Vermerk mit Stand-Hash (US-012, US-013) |
| NFR-10 | Zuverlässigkeit | Bei nicht ladbarem Katalog und ohne gespeicherten Stand (ab Release 2, F-03) erscheint innerhalb von 10 s eine Fehlermeldung mit erneutem Versuch (kein endloser Ladezustand) | Test mit simuliertem Netzwerkfehler und Timeout, ohne gespeicherten Stand |
| NFR-11 | Wartbarkeit / Erweiterbarkeit | Eine weitere Sprache lässt sich allein durch zusätzliche Übersetzungsdateien aufnehmen; das Katalogformat hat ein Versionsfeld | Test mit Dummy-Sprache; Schema-Prüfung; Prüfkette bricht ab, wenn die Laufzeit für eine eingetragene Sprache keine Formatregeln kennt (US-004/AK-11) |

## Ergänzungen für Release 2 (Entscheidung PO, 2026-12-09)

Die Schwellen übernehmen vorhandene Werte (3 s, 10 s, 500 KB); neue Zahlen wurden nicht erfunden.

| ID | Kategorie | Anforderung | Messung / Nachweis |
|---|---|---|---|
| NFR-12 | Zuverlässigkeit / Offline | Nach einmaligem erfolgreichem Laden mit Netz startet die App ohne Netz (Flugmodus) und zeigt die Liste in höchstens 3 s; alle Funktionen der Features F-01, F-02 und F-04 stehen zur Verfügung; der gespeicherte Umfang (App und Katalog) bleibt im Größenbudget von NFR-05 | E2E-Test mit blockiertem Netz (Chromium und, soweit möglich, WebKit); iPhone-Handtest im Flugmodus |
| NFR-13 | Zuverlässigkeit / Datenintegrität | Ein neuer Katalogstand ersetzt den gespeicherten nur, wenn er vollständig geladen und fehlerfrei geprüft ist (alles oder nichts); ein fehlgeschlagenes oder abgebrochenes Laden ändert den gespeicherten und den angezeigten Stand nie | Unit- und E2E-Tests mit abgebrochenem Abruf, HTTP-Fehler, ungültigem Katalog (`invalid-*.json`) |
| NFR-14 | Wartbarkeit / Datenqualität | Die Laufzeitprüfung des Katalogs (`parseCatalog`) wendet dieselben Datenregeln an wie die Prüfkette (Stufe 26): gültige Verweise, Eindeutigkeit, Wertebereiche | gemeinsame Fixtures `invalid-*.json`, die beide Prüfungen ablehnen müssen (US-015 AK-9) |
