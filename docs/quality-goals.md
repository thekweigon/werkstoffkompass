# Qualitätsziele (ISO/IEC 25010)

Die **Top-3** steuern Architekturentscheidungen; Schwellen werden in CI geprüft.

| Rang | Qualitätsmerkmal | Ziel | Schwelle / Gate |
|---|---|---|---|
| 1 | Funktionale Eignung | Alle Akzeptanzkriterien automatisiert getestet | `trace.sh`: 0 Stories ohne Test |
| 2 | Wartbarkeit | Verständlicher, modularer Code | Testabdeckung ≥ 80 %, Linter ohne Fehler |
| 3 | Sicherheit | Keine bekannten Schwachstellen | Dependency-Scan ohne hoch/kritisch |
| – | Benutzbarkeit | Bedienbar mit Handschuhen, barrierefrei | NFR-03, NFR-07: Touch-Ziele ≥ 44 × 44 CSS-Pixel |
| – | Zuverlässigkeit | Katalogfehler werden verständlich behandelt | NFR-10: Fehlermeldung nach höchstens 10 s (ohne gespeicherten Stand) |
| – | Zuverlässigkeit (ab Release 2) | App ist ohne Netz nutzbar, ein fehlgeschlagenes Aktualisieren verschlechtert nie den gespeicherten Stand | NFR-12: Offline-Start ≤ 3 s; NFR-13: alles oder nichts; NFR-14: Laufzeitprüfung wie Prüfkette |
| – | Effizienz | Schnelles Laden und Reagieren auf dem iPhone | NFR-05: Liste in ≤ 3 s (4G simuliert), ≤ 500 KB; NFR-06: Suche ≤ 100 ms |
| – | Übertragbarkeit | iOS Safari, Homescreen-App und Browser | NFR-08: aktuelle und vorherige Hauptversion, Viewport 320–430 px |

Entscheidung PO (2026-12-09): Schwellen aus den NFR-Vorschlägen übernommen.

## Arbeitsweise-Gates (Lehren aus Release 1, ab Release 2 je Story)

Diese Gates gelten zusätzlich zur Definition of Done in `CLAUDE.md`. Entscheidung PO (2026-12-09): übernommen.

| Gate | Regel | Nachweis |
|---|---|---|
| Vorschau früh | Jeder Story-Branch mit Oberflächen- oder Auslieferungsänderung hat eine Branch-Vorschau (Cloudflare Pages, ADR-0008); Smoke-Test dort, bevor das Review beginnt | Vorschau-Adresse im Plan und in `docs/plan/STATUS.md` |
| iPhone-Handtest früh | Jede Story mit sichtbarer Änderung wird auf einem echten iPhone geprüft (Safari und Homescreen-App), nicht erst am Release-Ende; die Punkte stehen in den Hinweisen der Story und in `docs/manual/handtest-iphone.md` | Handtest-Ergebnis je Story im Plan; bei Offline-Stories Pflicht, weil Service Worker in WebKit-Tests nur eingeschränkt nachweisbar sind |
| WebKit vor jedem Push | `scripts/check.sh` läuft vor jedem Push lokal einschließlich WebKit-E2E (`E2E_REQUIRE_WEBKIT=1`), nicht erst in der CI | Bericht der Aufgabe nennt den lokalen WebKit-Lauf |
| Release Notes vor dem Merge | Die Release Notes werden vor dem Merge des Release-Pull-Requests gegen die Stories abgeglichen (Umfang, bekannte Einschränkungen, Stand Französisch, Katalogstand) | Prüfpunkt in der Release-Checkliste |

