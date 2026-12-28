# Review US-022 und Release 0.3.0

- Gegenstand: Änderungen seit Release 0.2.0 – US-022 „Englisch als dritte Sprache“ und Release-Vorbereitung 0.3.0.
- Der Layout-Teil von US-022 (Zusammensetzungstabelle, Sprachumschalter, Kopfleiste, Detailansicht, Specs zu US-003) wurde vorher in zwei Runden geprüft und freigegeben (Pull Request #1).
- Prüfgrundlage: CLAUDE.md, US-022, US-004, ADR-0003, NFR.
- Datum: 2026-12-28 · Ergebnis: **FREIGABE** (keine Blocker)

## Ergebnis im Überblick

- **Spracherkennung (AK-1):** Englisch kommt allein über die Sprachdateien dazu (`meta.json` mit `status: beta`), die Erkennung über das Hauptkürzel greift für `en`; für alle anderen Gerätesprachen gilt US-004/AK-1 weiter. Gespeichert wird nur eine selbst getroffene Wahl – Nutzer eines englischen Geräts ohne eigene Wahl sehen nach dem Update Englisch (in den Release Notes genannt).
- **Vollständigkeit (AK-6):** Stufe 25 behandelt jede Nicht-Quellsprache gleich; alle Lock-Dateien für `en` sind vorhanden.
- **Testaufbau:** Unit- und E2E-Tests laufen standardmäßig mit deutscher Gerätesprache; Specs mit „fremder“ Gerätesprache nutzen jetzt `it-IT`.
- **Sicherheit:** keine neuen Abhängigkeiten, keine Änderung an CSP oder Headern, kein Logging, keine Secrets.
- **Doku:** CHANGELOG, Release Notes und Handtest 0.3.0 stimmig; englische Fassungen nachgezogen.

## Befunde

### Wichtig
- **W-1 Namen in den englischen Dokumenten:** Die neuen Dateien unter `docs/en/` übernehmen aus den deutschen Originalen den Vornamen des PO und den Kontonamen des Repo-Inhabers (u. a. `docs/en/house-rules.md`, Bautagebuch, Rohtexte Kapitel 11–13). Entschieden durch den PO (2026-12-28): Vorname und Kontoname dürfen bleiben.
- **W-2 Test zu US-022/AK-6:** `e2e/us-022-english.spec.ts` vergleicht nur die heutigen Schlüssel von `de` und `en`, prüft aber nicht, dass `scripts/check.sh` bei einem fehlenden englischen Text fehlschlägt. Abgesichert ist das Verhalten allgemein durch `scripts/check.d/lib/i18n-check.test.mjs` (US-004/AK-6, mit Französisch). Folgeaufgabe: Test `US-022/AK-6` mit Sprachen aus dem Register und temporärer Kopie.

### Hinweise
- **H-1:** Die 320-px-Prüfung für Englisch steckt in Specs zu US-003 und US-004; `US-022/AK-5` dort im Namen ergänzen.
- **H-2:** Der Test zu AK-3 prüft nur Nummer und Kurzname; Norm, Quelle und Bezeichnungen ergänzen oder auf US-004/AK-3 verweisen.
- **H-3:** `it-IT` als „nicht unterstützte Gerätesprache“ fest kodiert; Vorbedingung oder sicher unbekannten Code verwenden.
- **H-4:** Testzahlen und Datum in den Release Notes an den Endstand anpassen (erledigt mit dem abschließenden Prüflauf).

## Abnahme durch den Tester (2026-12-28)
ABGENOMMEN. Volle Kette grün; Regressionstests für US-002, US-009 und US-014 auf Englisch ergänzt. Befund F-1 (Datum im Handtest-Schritt 5 stand bei der Detailansicht statt der Übersicht) korrigiert.
