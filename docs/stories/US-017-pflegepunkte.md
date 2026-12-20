---
id: US-017
titel: Pflegepunkte – Actions pinnen, maskierbares Symbol, Kommentar zur Kopfzeile
feature: F-05
prioritaet: kann
status: in-arbeit
nfr: [NFR-02, NFR-08]
---

# US-017: Pflegepunkte – Actions pinnen, maskierbares Symbol, Kommentar zur Kopfzeile

**Als** Team **möchte ich** die Lieferkette der CI absichern, das App-Symbol auch für maskierende Plattformen korrekt bereitstellen und den Code der Kopfzeile verständlich dokumentieren, **damit** Release 2 keine bekannten kleinen Schulden aus Release 1 mitnimmt.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** die Workflow-Dateien unter `.github/workflows/`, **wenn** die Prüfkette läuft, **dann** verweist jede Angabe `uses:` auf einen vollständigen Commit-SHA (40 Hexzeichen), optional mit Versionskommentar; lokale Verweise (`./…`) sind ausgenommen; eine Angabe mit Tag oder Branch lässt die Prüfung mit Datei und Zeile scheitern.
- **AK-2:** **Gegeben** das `manifest.webmanifest`, **wenn** die Prüfkette läuft, **dann** enthält es mindestens ein Symbol mit `purpose: "maskable"` (192 und 512 px) getrennt von den Symbolen mit `purpose: "any"` (kein kombiniertes „any maskable“).
- **AK-3:** **Gegeben** die Bilddatei des maskierbaren Symbols, **wenn** ihr Inhalt geprüft wird, **dann** füllt der Hintergrund die gesamte Fläche ohne transparenten Rand, und alle Pixel der Bildmarke liegen innerhalb der Schutzzone (zentraler Kreis mit 80 % der Kantenlänge als Durchmesser).
- **AK-4:** **Gegeben** das bestehende iOS-Symbol (`apple-touch-icon`, 180 px), **wenn** die Prüfkette läuft, **dann** bleibt es vorhanden, quadratisch und ohne Transparenz (Regression; iOS maskiert selbst).
- **AK-5:** **Gegeben** eine neue Workflow-Datei oder eine Änderung an `uses:`, **wenn** der Pull Request geprüft wird, **dann** wird ein nicht gepinnter Verweis durch AK-1 erkannt und verhindert den Merge (CI als Gate).

## Hinweise / offene Fragen
- Entscheidung PO (2026-12-09): Die ergänzten Randfall-AK (AK-4, AK-5) sind bestätigt.
- INVEST: Größe S; unabhängig lieferbar; die drei Punkte sind klein und nur wegen gemeinsamer Herkunft (Review Release 1) gebündelt; bei Bedarf in Einzelstories teilbar. Priorität „kann“, da kein Nutzerwert für iPhone (maskierbares Symbol betrifft nur Android).
- **Review-Punkt, kein AK (nicht automatisch prüfbar):** Der Kommentar am Kopf von `src/app/AppShell.tsx` soll präzisieren, dass die Zentrierung des Titels „über die gesamte Leiste“ nur bei ausreichender Breite (Container ab 34 em) gilt; im iPhone-Hochformat (320–430 px, normale Schrift) bricht die Kopfzeile je nach Platz um bzw. zentriert den Titel nur im Platz neben dem Sprachumschalter. Der Entwickler prüft den Wortlaut am tatsächlichen Verhalten (Zeilenumbruch und Zentrierung) und der Reviewer bestätigt ihn. Keine Verhaltensänderung.
- Das Pinnen erzeugt Pflegeaufwand beim Aktualisieren der Actions; Vorgehen (manuell je Release oder Werkzeug) legt der Architekt im Plan fest; ein neues Werkzeug braucht eine Begründung im Plan.
- Arbeitsweise (Lehre Release 1): Vorschau und iPhone-Handtest: Homescreen-Symbol bleibt unverändert und nicht grau; Kopfzeile bei 320 px und 200 % Textgröße ohne seitliches Scrollen.
