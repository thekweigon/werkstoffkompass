# Changelog

Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [SemVer](https://semver.org/lang/de/).

Mit 0.3.1 ist das Projekt abgeschlossen; weitere Releases sind nicht geplant.

## [0.3.1] - 2026-12-29

Abschluss-Release. Es wird nicht ausgeliefert; die Produktion bleibt auf 0.3.0.

### Geändert
- Auslieferung vom Mac abgesichert (US-023, ADR-0013): Der Build erhält eine Kennung (`build-id.json`). `deploy.sh` lädt nur einen Build hoch, der zum ausgecheckten Stand passt, für die Produktion nur den aktuellen `main` von GitHub (neue Einstellung `DEPLOY_MAIN_URL`). Neue Anleitung [Auslieferung vom Mac](docs/manual/auslieferung-mac.md); die Hosting-Doku beschreibt den heutigen Weg.

### Projektabschluss
- Der Werkstoffkompass wird nicht weiterentwickelt und bleibt nur als Begleit-Repo zum Buch erhalten; danach ist das Repository archiviert (nur lesbar).
- Die offenen Stories US-011, US-018, US-019 und US-021 sind zurückgestellt. Englisch und Französisch bleiben Beta.

## [0.3.0] - 2026-12-28

Drittes Release: Englisch als dritte Sprache.

### Hinzugefügt
- Englisch als dritte Sprache der App (US-022): Geräte mit englischer Sprache starten auf Englisch; Zahlen und Daten folgen den englischen Formatregeln. Die Texte sind noch nicht fachlich geprüft (intern Beta).
- Englische Fassung der Dokumente unter `docs/en/` mit denselben Dateinamen, Einstieg in `README.en.md`. Das Deutsche bleibt die Quelle.

### Geändert
- Einheits- und E2E-Tests laufen standardmäßig mit deutscher Gerätesprache; die Kopfzeile hat auch zweizeilig eine ganzzahlige Höhe (US-022).
- Mit drei Sprachen bleibt die Kopfleiste bei 390 px einzeilig (schmalere Knöpfe des Sprachumschalters unter 430 px); auf sehr schmalen Geräten (unter 375 px) hat die Zusammensetzungstabelle mehr Platz (US-022).

### Behoben
- Englische Elementnamen und der Spaltenkopf „Element“ brechen bei 320 px nicht mehr im Wort um (US-022, US-003/AK-2, AK-10).

## [0.2.0] - 2026-12-21

Zweites Release. Es enthält alles aus dem Release-Kandidaten `0.2.0-rc.1` (siehe unten) plus die Änderungen seither. Handtest Abschnitt 18 („Anmeldung nötig“, US-020) wurde am 2026-12-21 auf dem iPhone bestanden.

### Hinzugefügt
- Zugangsschutz dauerhaft (Entscheidung PO 2026-12-21, ADR-0012): Produktion und Vorschauen bleiben hinter Cloudflare Access; Vision, Datenschutz und NFR-04 sind angepasst. Symbole und App-Beschreibung (`/icons/*`, `/manifest.webmanifest`) sind vom Schutz ausgenommen, damit das Kompass-Symbol auf dem Home-Bildschirm erscheint.
- Suche mit Punkt (US-002, AK-12 bis AK-15): Ein Punkt in der Suche zählt nur bei Werkstoffnummern (z. B. „1.4“ findet Nummern, „1.4301“ ebenso); Randfälle sind abgedeckt.
- Formatregeln je Sprache (US-004, AK-11): Die Prüfkette schlägt fehl, wenn für eine eingetragene Sprache keine Zahlen- und Datumsformate bekannt sind. Eine neue Sprache kann so nicht unbemerkt falsch formatieren.
- Auslieferung per GitHub Actions und Wrangler (US-018, ADR-0010): Workflow, Skripte und Prüfungen sind vorbereitet; GitHub Actions ist derzeit pausiert, ausgeliefert wird bis auf Weiteres vom Mac des Product Owners.
- Prüfkette auf macOS (US-019): Prüfstufen laufen mit der vorinstallierten Shell und melden bei einem Abbruch nie mehr falsch grün; eine neue Prüfung erkennt Konstrukte, die nur unter Linux laufen.
- Offline-Nutzung (US-005, US-006): Nach dem ersten Öffnen mit Netz startet die App auch ohne Netz, auch als Home-Bildschirm-App und bei direkt geöffneten Werkstoff-Adressen. Die App-Oberfläche liegt dafür im Service Worker (`sw.js`), der Katalog wird im Gerät gespeichert und beim Start sofort daraus angezeigt. Ohne Service Worker oder Speicher (z. B. Privater Modus) arbeitet die App wie bisher nur mit Netz. Entscheidung: ADR-0009.
- Statuszeile „Katalogstand: <Datum>“ in der Übersicht, mit Hinweis „Offline – gespeicherter Stand“, wenn die letzte Prüfung an der Verbindung scheiterte (US-007). Der Hinweis verschwindet bei wiederkehrendem Netz ohne Neuladen und wird von VoiceOver angesagt.
- Hinweise auf Neues (US-008): „Neuer Katalogstand verfügbar“ mit „Jetzt anzeigen“ (Liste, Suche, Filter und Scrollposition bleiben, bis du tippst) und „Neue Version verfügbar“ mit „Jetzt neu laden“. Ohne Aktion gilt der neue Katalog beim nächsten Öffnen und die neue App-Version nach vollständigem Beenden der App.
- „Auf Aktualisierung prüfen“ (US-008): Prüft von Hand auf einen neuen Katalogstand; Meldungen „Katalog ist aktuell“, „Neuer Katalogstand verfügbar“, „Keine Verbindung“, „Fehler beim Aktualisieren“ mit „Erneut versuchen“. Ein neuer Stand ersetzt den gespeicherten nur, wenn er vollständig und fehlerfrei geprüft ist.
- Entsprechungen in anderen Normen (US-009): Die Detailansicht zeigt Vergleichsbezeichnungen nach Normsystem getrennt, mit dem Hinweis „Näherung ohne Gewähr, keine Gleichwertigkeitsaussage.“, und verweist auf weitere Werkstoffe mit derselben Bezeichnung. Prüfstufe 26 lehnt unbekannte Normsysteme und doppelte Kombinationen im gelieferten Katalog ab.
- Filter „Normsystem“ (US-010) in der Übersicht, kombinierbar mit Suche, Gruppe und Element; steht als Parameter in der Adresse.
- Prüfwerkzeug für französische Texte (US-012, nur Entwickler): `node scripts/i18n-review.mjs list` erzeugt eine geordnete Prüfliste aller französischen Texte mit deutschem Quelltext unter `docs/review/`; `--since-approval` nur seit der letzten Freigabe.
- Freigabeprüfung (US-013, nur Entwickler): Die Prüfkette verlangt für den Status `released` einen Freigabe-Vermerk unter `docs/review/` zum aktuellen Textstand und prüft die Dokumentation auf überholte Statusangaben. Die App zeigt an keiner Stelle einen Beta-Hinweis (Test `e2e/us-013-no-beta.spec.ts`).
- Neuer Guard G15 (US-005): Offline-Tests dürfen das Netz nicht über Playwright, sondern nur über den Testserver steuern. Neue Entwicklungsabhängigkeit `fake-indexeddb` (nur Tests).
- Seitentitel je Ansicht (US-014): Tab-Übersicht und Verlauf in Safari zeigen jetzt „Werkstoffübersicht – Werkstoffkompass“, bei einem Werkstoff z. B. „1.4301 X5CrNi18-10 – Werkstoffkompass“, bei unbekanntem Werkstoff „Werkstoff nicht gefunden – Werkstoffkompass“. Der Titel wechselt mit der Sprache (Französisch: „Liste des matériaux – Werkstoffkompass“) und lautet beim Laden oder bei einem Ladefehler „Werkstoffkompass“ bzw. „Werkstoff – Werkstoffkompass“. Für Bildschirmleser ist der Seitenwechsel dadurch besser erkennbar.
- Maskierbares App-Symbol (US-017): eigene Symbole in 192 und 512 Pixel für Plattformen, die Symbole zuschneiden (vor allem Android). Das Symbol auf dem iPhone-Homescreen bleibt unverändert.
- Neue Prüfstufen (US-017): Stufe 27 prüft App-Symbole und Manifest, Stufe 28 prüft, dass alle Actions in den CI-Workflows auf einen festen Commit gepinnt sind.
- Neuer Guard G14 (US-016): Katalogtexte (Gruppen- und Elementnamen) dürfen nur über die zentrale Funktion gelesen werden.
- Anmeldung nötig erkennen (US-020): Läuft die Anmeldung beim Zugangsschutz ab (Weiterleitung, 401/403 oder Anmeldeseite statt Katalog), zeigt die App „Anmeldung nötig – gespeicherter Stand“ mit der Schaltfläche „Anmelden“ statt „Offline“ oder „Fehler beim Aktualisieren“; auch bei „Auf Aktualisierung prüfen“. Der gespeicherte Katalog bleibt unverändert nutzbar. Ohne gespeicherten Stand erscheint „Anmeldung nötig“ statt „Keine Verbindung“. „Anmelden“ führt zur Anmeldeseite und danach zurück in die App; ohne Netz bleibt die App offen und zeigt „Offline“. Deutsch und Französisch, VoiceOver sagt den Hinweis höflich an. Der Service Worker beantwortet nur diese Navigation (`./?login`) netzwerk-zuerst; Pfade unter `cdn-cgi/` beantwortet er nie aus dem Speicher, und nach der Anmeldung sucht er sofort nach einer neuen App-Version. Nach der Anmeldung kann „Neue Version verfügbar“ erscheinen, obwohl der neue Code schon läuft. **Hinweis für Vorschau-Geräte (Handtest H8):** Geräte mit der bisherigen Vorschau-Version (alter Service Worker) kommen mit abgelaufener Sitzung nicht von selbst heraus. Vorschau-Geräte vor dem Widerruf einer Sitzung einmal mit gültiger Sitzung öffnen, bis die neue Version übernommen ist; sonst die Homescreen-App löschen und neu hinzufügen. Die Produktion (0.1.0, ohne Service Worker) ist nicht betroffen.

### Geändert
- Katalog wird beim Laden vollständig geprüft (US-015): Verweise (Gruppe, Quelle) und Eindeutigkeit (Kennungen, Nummern, Elemente, Reihenfolge) werden jetzt auch in der App kontrolliert. Ein widersprüchlicher Katalog wird nicht angezeigt, sondern führt zur Fehlermeldung mit „Erneut versuchen“. Der Demokatalog besteht die Prüfung; für Nutzer ändert sich damit nichts. Regeln sind im Liefervertrag in Integritätsregeln (App und Prüfstufe 26) und Lieferregeln (nur Prüfstufe 26) getrennt; jede hat eine Kennung in der Fehlermeldung.
- Fehlt ein Name in der gewählten Sprache, zeigt die App einheitlich den deutschen Text (mit Sprachauszeichnung für VoiceOver) und, wenn auch der fehlt, die Kennung bzw. das Elementsymbol, nie einen technischen Schlüssel (US-016).
- CI: `actions/checkout` und `actions/setup-node` sind per Commit-SHA gepinnt (US-017). Aktualisierung manuell je Release, siehe README.

### Behoben
- Zusammensetzungstabelle: Die Gehaltsangabe bricht nicht mehr unglücklich um (Spaltenbreiten der Elementtabelle, US-003, Handtest 6.7; Nachtest bestanden 2026-12-12).

### Dokumentation
- Bedienungsanleitung Abschnitt 14 „Anmeldung nötig“, Handtest Abschnitt 18, Hosting-Anleitung „Abgelaufene Sitzung“ (US-020).
- README: Prüfstufen 27 und 28, Guard G14, Vorgehen zum Aktualisieren der Actions; Handtest-Liste um Abschnitt 8 ergänzt; Release-Checkliste im Playbook um „Actions aktualisieren“ ergänzt.
- Vision, Datenschutz und NFR-04 an den dauerhaften Zugangsschutz angepasst; Playbook für den PO.
- US-020: Befund F-2 (Hängen von IndexedDB nach „Zurück“ von der Anmeldeseite) ist eine Eigenheit von Playwright-WebKit unter Linux; auf dem iPhone nicht reproduzierbar (Handtest 18.14).
- Französisch-Prüfliste zum Textstand `3c65e40c06be` (116 Zeilen): `docs/review/fr-pruefliste-3c65e40c06be.md` (US-012).
- Release Notes `docs/releases/0.2.0.md`.

### Bekannte Einschränkungen
- Französisch ist Beta bis zur menschlichen Prüfung (US-012/US-013); die App zeigt keinen Hinweis.
- VoiceOver-Handtest (Abschnitte 3 und 15) folgt nach dem Release (Entscheidung PO 2026-12-10).
- US-018: Der erste Lauf von GitHub Actions steht aus (AK-9); Auslieferung erfolgt bis auf Weiteres vom Mac des PO. US-019: AK-6 und AK-7 (Doku, Mac-Handtest bestanden 2026-12-12) sind in `scripts/trace.sh` noch nicht als erledigt erfasst.
- US-011 (Werkstoffe vergleichen) ist zurückgestellt, US-021 (Rauchtest hinter dem Zugangsschutz) folgt nach dem Release.
- Der Katalog besteht weiter aus Demodaten ohne Gewähr.

## [0.2.0-rc.1] - 2026-12-16

**Release-Kandidat, nur Vorschau. Die Produktion bleibt bei 0.1.0.** Funktional vollständiger Kandidat für 0.2.0; ausgeliefert wird er nur auf der Vorschau. Kein Tag, kein Merge nach `main`.

### Hinzugefügt
- Suche mit Punkt (US-002, AK-12 bis AK-15): Ein Punkt in der Suche zählt nur bei Werkstoffnummern (z. B. „1.4“ findet Nummern, „1.4301“ ebenso); Randfälle sind abgedeckt.
- Formatregeln je Sprache (US-004, AK-11): Die Prüfkette schlägt fehl, wenn für eine eingetragene Sprache keine Zahlen- und Datumsformate bekannt sind. Eine neue Sprache kann so nicht unbemerkt falsch formatieren.
- Auslieferung per GitHub Actions und Wrangler (US-018, ADR-0010): Workflow, Skripte und Prüfungen sind vorbereitet; GitHub Actions ist derzeit pausiert, ausgeliefert wird bis auf Weiteres vom Mac des Product Owners.
- Prüfkette auf macOS (US-019): Prüfstufen laufen mit der vorinstallierten Shell und melden bei einem Abbruch nie mehr falsch grün; eine neue Prüfung erkennt Konstrukte, die nur unter Linux laufen.
- Offline-Nutzung (US-005, US-006): Nach dem ersten Öffnen mit Netz startet die App auch ohne Netz, auch als Home-Bildschirm-App und bei direkt geöffneten Werkstoff-Adressen. Die App-Oberfläche liegt dafür im Service Worker (`sw.js`), der Katalog wird im Gerät gespeichert und beim Start sofort daraus angezeigt. Ohne Service Worker oder Speicher (z. B. Privater Modus) arbeitet die App wie bisher nur mit Netz. Entscheidung: ADR-0009.
- Statuszeile „Katalogstand: <Datum>“ in der Übersicht, mit Hinweis „Offline – gespeicherter Stand“, wenn die letzte Prüfung an der Verbindung scheiterte (US-007). Der Hinweis verschwindet bei wiederkehrendem Netz ohne Neuladen und wird von VoiceOver angesagt.
- Hinweise auf Neues (US-008): „Neuer Katalogstand verfügbar“ mit „Jetzt anzeigen“ (Liste, Suche, Filter und Scrollposition bleiben, bis du tippst) und „Neue Version verfügbar“ mit „Jetzt neu laden“. Ohne Aktion gilt der neue Katalog beim nächsten Öffnen und die neue App-Version nach vollständigem Beenden der App.
- „Auf Aktualisierung prüfen“ (US-008): Prüft von Hand auf einen neuen Katalogstand; Meldungen „Katalog ist aktuell“, „Neuer Katalogstand verfügbar“, „Keine Verbindung“, „Fehler beim Aktualisieren“ mit „Erneut versuchen“. Ein neuer Stand ersetzt den gespeicherten nur, wenn er vollständig und fehlerfrei geprüft ist.
- Entsprechungen in anderen Normen (US-009): Die Detailansicht zeigt Vergleichsbezeichnungen nach Normsystem getrennt, mit dem Hinweis „Näherung ohne Gewähr, keine Gleichwertigkeitsaussage.“, und verweist auf weitere Werkstoffe mit derselben Bezeichnung. Prüfstufe 26 lehnt unbekannte Normsysteme und doppelte Kombinationen im gelieferten Katalog ab.
- Filter „Normsystem“ (US-010) in der Übersicht, kombinierbar mit Suche, Gruppe und Element; steht als Parameter in der Adresse.
- Prüfwerkzeug für französische Texte (US-012, nur Entwickler): `node scripts/i18n-review.mjs list` erzeugt eine geordnete Prüfliste aller französischen Texte mit deutschem Quelltext unter `docs/review/`; `--since-approval` nur seit der letzten Freigabe.
- Freigabeprüfung (US-013, nur Entwickler): Die Prüfkette verlangt für den Status `released` einen Freigabe-Vermerk unter `docs/review/` zum aktuellen Textstand und prüft die Dokumentation auf überholte Statusangaben. Die App zeigt an keiner Stelle einen Beta-Hinweis (Test `e2e/us-013-no-beta.spec.ts`).
- Neuer Guard G15 (US-005): Offline-Tests dürfen das Netz nicht über Playwright, sondern nur über den Testserver steuern. Neue Entwicklungsabhängigkeit `fake-indexeddb` (nur Tests).
- Seitentitel je Ansicht (US-014): Tab-Übersicht und Verlauf in Safari zeigen jetzt „Werkstoffübersicht – Werkstoffkompass“, bei einem Werkstoff z. B. „1.4301 X5CrNi18-10 – Werkstoffkompass“, bei unbekanntem Werkstoff „Werkstoff nicht gefunden – Werkstoffkompass“. Der Titel wechselt mit der Sprache (Französisch: „Liste des matériaux – Werkstoffkompass“) und lautet beim Laden oder bei einem Ladefehler „Werkstoffkompass“ bzw. „Werkstoff – Werkstoffkompass“. Für Bildschirmleser ist der Seitenwechsel dadurch besser erkennbar.
- Maskierbares App-Symbol (US-017): eigene Symbole in 192 und 512 Pixel für Plattformen, die Symbole zuschneiden (vor allem Android). Das Symbol auf dem iPhone-Homescreen bleibt unverändert.
- Neue Prüfstufen (US-017): Stufe 27 prüft App-Symbole und Manifest, Stufe 28 prüft, dass alle Actions in den CI-Workflows auf einen festen Commit gepinnt sind.
- Neuer Guard G14 (US-016): Katalogtexte (Gruppen- und Elementnamen) dürfen nur über die zentrale Funktion gelesen werden.
- Anmeldung nötig erkennen (US-020): Läuft die Anmeldung beim Zugangsschutz ab (Weiterleitung, 401/403 oder Anmeldeseite statt Katalog), zeigt die App „Anmeldung nötig – gespeicherter Stand“ mit der Schaltfläche „Anmelden“ statt „Offline“ oder „Fehler beim Aktualisieren“; auch bei „Auf Aktualisierung prüfen“. Der gespeicherte Katalog bleibt unverändert nutzbar. Ohne gespeicherten Stand erscheint „Anmeldung nötig“ statt „Keine Verbindung“. „Anmelden“ führt zur Anmeldeseite und danach zurück in die App; ohne Netz bleibt die App offen und zeigt „Offline“. Deutsch und Französisch, VoiceOver sagt den Hinweis höflich an. Der Service Worker beantwortet nur diese Navigation (`./?login`) netzwerk-zuerst; Pfade unter `cdn-cgi/` beantwortet er nie aus dem Speicher, und nach der Anmeldung sucht er sofort nach einer neuen App-Version. Nach der Anmeldung kann „Neue Version verfügbar“ erscheinen, obwohl der neue Code schon läuft. **Hinweis für Vorschau-Geräte (Handtest H8):** Geräte mit der bisherigen Vorschau-Version (alter Service Worker) kommen mit abgelaufener Sitzung nicht von selbst heraus. Vorschau-Geräte vor dem Widerruf einer Sitzung einmal mit gültiger Sitzung öffnen, bis die neue Version übernommen ist; sonst die Homescreen-App löschen und neu hinzufügen. Die Produktion (0.1.0, ohne Service Worker) ist nicht betroffen.

### Geändert
- Katalog wird beim Laden vollständig geprüft (US-015): Verweise (Gruppe, Quelle) und Eindeutigkeit (Kennungen, Nummern, Elemente, Reihenfolge) werden jetzt auch in der App kontrolliert. Ein widersprüchlicher Katalog wird nicht angezeigt, sondern führt zur Fehlermeldung mit „Erneut versuchen“. Der Demokatalog besteht die Prüfung; für Nutzer ändert sich damit nichts. Regeln sind im Liefervertrag in Integritätsregeln (App und Prüfstufe 26) und Lieferregeln (nur Prüfstufe 26) getrennt; jede hat eine Kennung in der Fehlermeldung.
- Fehlt ein Name in der gewählten Sprache, zeigt die App einheitlich den deutschen Text (mit Sprachauszeichnung für VoiceOver) und, wenn auch der fehlt, die Kennung bzw. das Elementsymbol, nie einen technischen Schlüssel (US-016).
- CI: `actions/checkout` und `actions/setup-node` sind per Commit-SHA gepinnt (US-017). Aktualisierung manuell je Release, siehe README.

### Behoben
- Zusammensetzungstabelle: Die Gehaltsangabe bricht nicht mehr unglücklich um (Spaltenbreiten der Elementtabelle, US-003, Handtest 6.7; Nachtest bestanden 2026-12-12).

### Dokumentation
- Bedienungsanleitung Abschnitt 14 „Anmeldung nötig“, Handtest Abschnitt 18 (H8), Hosting-Anleitung „Abgelaufene Sitzung“ (US-020).
- README: Prüfstufen 27 und 28, Guard G14, Vorgehen zum Aktualisieren der Actions; Handtest-Liste um Abschnitt 8 (Release 2) ergänzt; Release-Checkliste im Playbook um „Actions aktualisieren“ ergänzt.
- US-015 und US-016 haben im Normalfall keine sichtbare Änderung und keinen eigenen Handtest. Die geplanten Wegwerf-Vorschau-Branches entfallen (aus der Cloud kann nur der Arbeitsbranch gepusht werden); abgedeckt durch E2E-Tests in Chromium und WebKit.
- Französisch-Prüfliste zum Textstand `3c65e40c06be` (116 Zeilen) erzeugt: `docs/review/fr-pruefliste-3c65e40c06be.md` (US-012). Die Prüfung durch einen Menschen steht aus.
- Release-Notiz `docs/releases/0.2.0-rc.1.md`.

### Bekannte Einschränkungen (Release-Kandidat)
- Französisch ist Beta bis zur menschlichen Prüfung (US-012/US-013); die App zeigt keinen Hinweis.
- Handtest Abschnitt 18 (US-020, H8) und Befund F-2 (Punkt 18.14) sind offen; sie folgen nach der Sperre bis 2026-12-21, 13:00. VoiceOver-Handtest (Abschnitte 3, 15) folgt nach dem Release.
- US-018: Der erste Lauf von GitHub Actions steht aus (AK-9), ebenso die Doku (AK-15 bis AK-17). US-019: AK-6 und AK-7 sind noch nicht als erledigt in `scripts/trace.sh` erfasst. US-021 (Rauchtest hinter dem Zugangsschutz) ist nicht umgesetzt. US-011 (Werkstoffe vergleichen) ist zurückgestellt.
- Vorschau-Geräte mit älterer Vorschau-Version (alter Service Worker) kommen mit abgelaufener Sitzung nicht von selbst heraus: vorher einmal mit gültiger Sitzung öffnen oder die Homescreen-App löschen und neu hinzufügen.
- Der Katalog besteht weiter aus Demodaten ohne Gewähr.

## [0.1.0] - 2026-12-09

### Hinzugefügt
- Werkstoffkompass Release 1 (Web-App/PWA für das iPhone):
  - US-001 Werkstoffübersicht: Liste aller Werkstoffe (Nummer, Kurzname, Gruppe), sortiert nach Gruppe und Nummer; Ladehinweis, Fehlermeldung mit „Erneut versuchen“, Hinweis „Katalog ist leer“; Eintrag öffnet die Details.
  - US-002 Suche und Filter: Suche über Werkstoffnummer, Kurzname und Vergleichsbezeichnung (ignoriert Groß-/Kleinschreibung, Leerzeichen, Punkte, Bindestriche); Filter nach Werkstoffgruppe und Legierungselement (UND-Verknüpfung); Trefferzahl per Live-Region; „Keine Treffer“ mit Zurücksetzen.
  - US-003 Werkstoffdetails: Metadaten, Vergleichsbezeichnungen (wenn vorhanden), Elementtabelle mit Gehalt (Bereich, ≤, ≥, fester Wert, Rest), Quelle und Hinweis „Demodaten ohne Gewähr“; eigene Adresse je Werkstoff (Hash-Routing), Zurück erhält Suche, Filter und Scrollposition; „Werkstoff nicht gefunden“.
  - US-004 Sprache: Deutsch und Französisch, Umschalter ohne Neuladen, Wahl wird gespeichert, Startsprache nach Gerätesprache, `lang`-Attribut, Zahlenformat nach App-Sprache; weitere Sprachen allein durch neue Dateien in `src/i18n/locales/`.
  - Dunkelmodus nach Geräteeinstellung, Home-Bildschirm-App (Manifest, Symbole), Barrierefreiheit nach WCAG 2.2 AA (VoiceOver-Bezeichnungen, Touch-Ziele mindestens 44 × 44 Pixel).
- Demokatalog `public/data/catalog.json` (Schema v1): 41 Werkstoffe (14 Stähle, 14 nichtrostende Stähle, 13 Aluminiumlegierungen), Liefervertrag und Quellenbeschreibung unter `docs/data/`.
- Hosting-Vorbereitung für Cloudflare Pages (ADR-0008): Security-Header und Cache-Regeln in `public/_headers`, Node-Version 22 über `.nvmrc`, Einrichtungsanleitung `docs/manual/hosting-cloudflare.md`.
- Dokumentation: Bedienungsanleitung `docs/manual/bedienung.md`, Handtest-Checkliste, Entwickler-README.
- Playbook für Product Owner (`docs/playbook-product-owner.md`): Briefings, Rückfragen, Freigaben, Release-Schnitt, Abnahme, Stolperfallen.
- `scripts/worktree-setup.sh`: verlinkt `node_modules` und `.venv` in Agenten-Worktrees.
- `scripts/check.sh`: Stufenauswahl (`scripts/check.sh 10 30`), `--list`, Laufzeit je Stufe.
- README: Checkliste „Vor dem Start“ (Git-Identität, Lizenz, Datenrechte, Sprachen).
- CLAUDE.md: Regeln für Parallelarbeit im Team, Testregeln, KI und ML im Produkt, Briefings.

### Geprüft
- Handtest auf dem iPhone laut Checkliste (`docs/manual/handtest-iphone.md`) durch den Product Owner bestanden (2026-12-09), Nachtest nach den Review-Korrekturen bestanden. WebKit wird lokal und in der CI geprüft.

### Behoben
- Zurück zur Liste stellt die Scrollposition auch in WebKit und bei spät wachsendem Inhalt robust wieder her, einschließlich der Rückkehr zum Listenanfang (US-003).
- Wortumbruch in der Zusammensetzungstabelle und in den Allgemein-Angaben nicht mehr mitten im Wort; Tabellenspalten mit Prozentbreiten statt fester Breiten, damit sie bei großer Schrift lesbar bleiben (US-003).
- Detailansicht, Kopfzeile und Sprachumschalter laufen bei 320 px und 200 % Schrift nicht mehr horizontal über (US-003, US-004).

### Bekannte Einschränkungen (Release 1)
- Französisch ist Beta: die Texte sind noch nicht fachlich geprüft (in der App kein Hinweis).
- Der Katalog besteht aus Demodaten ohne Gewähr; Vergleichsbezeichnungen und Katalog wurden vom Product Owner per Plausibilitätsprüfung für Release 1 freigegeben, Grenzwerte und Bezeichnungen aber nicht einzeln gegen Normen geprüft (`docs/data/katalog-quellen.md`).
- Nur online nutzbar; es gibt keinen Offline-Betrieb. (Ab 0.2.0 überholt, siehe oben.)
- Die Quelle eines Werkstoffs wird nur als Text angezeigt (kein Link).

### Geändert
- `/deliver` Phase 3: Pflichtinhalt jedes Worktree-Auftrags, Zusammenführen per Cherry-Pick, abschließender Gesamtlauf ohne Parallellast.
- `architect`: schnelle, stufenweise Prüfkette; Selbstprüfung des Plans (ein Schreiber je Datei, generierte Dateien, Teilung ab Größe L); Mehrsprachigkeit früh entscheiden.
- `requirements-analyst`: Teilungsvorschlag für große Stories, Entscheidungen mit Datum in der Story.
- Entwickler-Agenten: Worktree-Regeln.
- `bin/new-project`: läuft auf macOS und Linux, prüft die Git-Identität.
