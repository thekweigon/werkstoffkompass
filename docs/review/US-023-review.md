# Review US-023: Auslieferung vom Mac absichern

- Gegenstand: Branch `claude/modest-allen-r07zk8`. Runde 1: Umsetzung T1–T3 und T5 (Build-Kennung, Prüfungen in `deploy.sh`, Anleitung, Architektur-Doku). Runde 2: Korrekturen nach Runde 1 und Abnahmetests.
- Prüfgrundlage: CLAUDE.md, US-023 (13 AK, Entscheidungen PO), Plan `docs/plan/US-023.md`, ADR-0013, ADR-0010, ADR-0009, US-018, US-019, NFR.
- Datum: 2026-12-28

## Runde 1 (Ergebnis: Änderungen nötig)

| Befund | Inhalt | Erledigt durch |
|---|---|---|
| B1 Blocker | Direkter Aufruf von `/build-id.json` im Browser lieferte über den Service Worker die App statt der Datei; Schritt 8 der Anleitung war so nicht erfüllbar. | `src/sw/strategy.ts`: `build-id.json` wird wie `sw.js` immer ans Netz durchgereicht (Tests `US-023/AK-6`); Stufe 40 prüft nur noch die Precache-Liste; ADR-0009, ADR-0013, Plan berichtigt. |
| W1 Wichtig | Anleitung nannte nicht alle Meldungen von `deploy.sh`; „nichts hochgeladen“ galt pauschal. | Anleitung ergänzt; Zusage auf Meldungen beschränkt, die so enden; Test leitet die Meldungen aus `deploy.sh` ab. |
| W2 Wichtig | Ein Fehler von `is-production` galt als „Vorschau“ und schaltete die Produktionsprüfungen ab (AK-11). | Ziel einmal ermittelt; nur Exit 0 und 1 gelten, sonst Abbruch „Ziel nicht ermittelbar“; Regressionstests mit Exit 2 und 137. |
| Abnahme F1 | Dateianzahl zählte neue Ordner als eine Datei (AK-4). | `--untracked-files=all` in `deploy.sh` und `build-id.mjs`, Regressionstests. |
| Hinweise | macOS-Zugriffsabfragen beim Suchen des Klons; Maskierung von Zugangsdaten in der Adresse ungetestet; ADR-0013 veraltet zum Notweg; Notweg in der Hosting-Doku und Mac-Anleitung uneinheitlich; Story-Status. | Anleitung ergänzt; Test zur Maskierung; ADR-0013 berichtigt; Notweg nach Entscheidung PO vereinheitlicht; Status beim Abschluss. |

## Runde 2 (Ergebnis: Änderungen nötig, nur Doku und eine Absicherung)

- **Wichtig 1:** Hosting-Doku ließ die lokale Prüfkette im Notweg weg, US-018/AK-17 (3) verlangte sie. **Entscheidung PO (2026-12-28):** keine Prüfkette am Mac, solange US-019 offen ist; ausgeliefert wird nur der Stand, der im Release-Pull-Request unter Linux grün geprüft wurde. US-018 und Hosting-Doku angepasst.
- **Wichtig 2:** Der Tipp „Seite neu laden“ in Schritt 8 hilft bei der ersten Auslieferung nicht, weil noch der alte Service Worker die Seite steuert. Ersetzt durch privates Fenster bzw. zuerst „Jetzt neu laden“ in der App.
- **Hinweis:** Exit 1 von `is-production` bleibt theoretisch mehrdeutig. Zusätzliche Absicherung: Branch `main` ohne Produktionsziel bricht ab („Ziel widersprüchlich“).
- **Hinweis:** Plan an einigen Stellen veraltet – nachgetragen.
- **Hinweis:** Stufe 40 hängt am Ausgabeformat des Minifiers; ein geändertes Format macht die Stufe rot (sichere Richtung).

## Positiv geprüft

Alle Prüfungen laufen vor dem ersten Aufruf von Wrangler, ohne Notausgang; das Skript baut nie selbst. Fehler werden ausdrücklich behandelt, bash 3.2 kompatibel. Build-Kennung deterministisch, nicht im Precache, Version von `sw.js` unverändert. Tests isoliert in temporären Repositories ohne Netz. Keine neuen Abhängigkeiten, keine Adressen oder Zugangsdaten im neuen Text.

## Abnahme

Runde 1: zurück an Entwicklung (F1, F2, F3). Runde 2: **ABGENOMMEN** – volle Prüfkette grün (489 Unit-Tests, 1701 E2E bestanden, 5 übersprungen), alle 13 AK mit Test. Offen nur Nachweise außerhalb der Prüfkette: Handtest der Anleitung am Mac (AK-7, bash 3.2, SSH) und erster Lauf in GitHub Actions (AK-5, blockiert nicht).
