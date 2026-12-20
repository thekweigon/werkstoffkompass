# ADR-0006: Prüfkette und Test-Browser – WebKit in CI verbindlich, Chromium-Ausweg lokal

- **Status:** angenommen (Freigabe 1 durch PO, 2026-12-09)
- **Datum:** 2026-12-09
- **Bezug:** NFR-02, NFR-03, NFR-05, NFR-06, NFR-07, NFR-08, NFR-09, Qualitätsziele 1–3

## Kontext
NFR-08 verlangt iOS Safari. Playwright testet Safari-nahe Engines über seinen WebKit-Build. Im Agenten-Container ist Playwright 1.63.0 mit Chromium unter `/opt/pw-browsers` vorinstalliert; **WebKit fehlt, und der Download ist durch den Netzwerk-Proxy gesperrt** (Befund 2026-12-09). GitHub Actions (`ubuntu-latest`) kann WebKit installieren. Die Prüfkette soll schon jetzt grün laufen, obwohl noch kein Code existiert, und unter 10 Minuten bleiben.

## Optionen
| Option | Vorteile | Nachteile |
|---|---|---|
| **A: Zwei Playwright-Projekte `webkit-iphone` und `chromium-iphone`; lokal ohne WebKit nur Chromium mit Warnung, in CI WebKit Pflicht** | Agenten können lokal testen; Nachweis NFR-08 in CI | Safari-Eigenheiten fallen lokal erst in CI auf |
| B: WebKit überall Pflicht | strenger | lokal im Container nie grün, Agenten blockiert |
| C: Nur Chromium | einfach | NFR-08 nicht nachweisbar |

## Entscheidung
Option A, ergänzt um einen kurzen Handtest auf einem echten iPhone vor dem Release (Frage an den PO).

**Stufen** (`scripts/check.sh <nr>` führt einzelne Stufen aus):
| Stufe | Inhalt | Nachweis |
|---|---|---|
| `10-lint.sh` | ESLint (inkl. jsx-a11y) ohne Warnungen, Prettier | Qualitätsziel 2 |
| `15-guards.sh` | grep-Guards G1–G10: Plattform-APIs, Netzwerk, Formatierung, framework-freie Fachlogik, Katalogzugriff, unsicheres HTML, Navigation, Texte im JSX, Farben/Schriften nur als Design-Variablen | ADR-0002…0005, 0007 |
| `20-typecheck.sh` | `tsc -b` strict | Qualitätsziel 2 |
| `25-i18n.sh` | Selbsttest + Vollständigkeit, Platzhalter, veraltete Übersetzungen, Katalogtexte | NFR-09, NFR-11, US-004 AK-6 |
| `26-catalog.sh` | ajv gegen Schema v1 + Datenregeln | ADR-0002, NFR-11 |
| `30-unit.sh` | Vitest mit Abdeckung ≥ 80 % (Zeilen, Anweisungen, Funktionen, Zweige) inkl. Zeitmessung NFR-06 | Qualitätsziele 1, 2 |
| `40-build-size.sh` | `vite build`, Summe aller Dateien gzip -9 ≤ 500 000 Byte | NFR-05 |
| `50-e2e.sh` | Playwright gegen `vite preview`: E2E, axe (WCAG 2.2 AA) in hellem **und** dunklem Modus, Touch-Geometrie ≥ 44 × 44 px / 8 px Abstand, Viewports 320/375/430 px, gedrosseltes Laden (Chromium-CDP: 1,6 Mbit/s, 150 ms) ≤ 3 s | NFR-03, -05, -07, -08, -10 |
| `60-audit.sh` | `npm audit --audit-level=high` über **alle** Abhängigkeiten (auch Build-Werkzeuge) | NFR-02, Qualitätsziel 3 |
| `70-trace.sh` | `scripts/trace.sh` | Qualitätsziel 1 |

- **Überspringen:** Solange kein `package.json` existiert, überspringen Node-Stufen mit Hinweis (exit 0). Sobald es existiert, ist Überspringen ausgeschlossen; fehlende `node_modules` sind ein Fehler. `25-i18n` und `26-catalog` überspringen nur, solange ihre Eingabedateien fehlen.
- **Geschwindigkeit:** Vitest mit begrenzten Workern (`maxWorkers: '50%'`) und zentralem `testTimeout` (10 s) in `vitest.config.ts`; Playwright mit `workers: '50%'`, `fullyParallel: true`, zentralen Zeitlimits in `playwright.config.ts`. Ziel Gesamtlauf < 5 Minuten.
- **Versionen:** `@playwright/test` exakt `1.63.0` (= vorinstallierte Browser `chromium-1243`); `PLAYWRIGHT_BROWSERS_PATH` bleibt unverändert. CI installiert Browser mit `npx playwright install --with-deps chromium webkit`.
- **Lighthouse** läuft nicht in der Prüfkette (zu schwer); NFR-05 wird durch Größenbudget + gedrosselten Ladetest nachgewiesen.

## Konsequenzen
- Lokal grün heißt: alles außer WebKit nachgewiesen. Ein PR ist erst mit grünem CI-Lauf (inkl. WebKit) abnahmefähig.
- Ein Update von `@playwright/test` erfordert passende Browser im Container und in CI.
- **Katalog bis zur Datenlieferung:** Den Demokatalog `public/data/catalog.json` liefert ein externes Team (`docs/data/katalog-liefervertrag.md`). Bis dahin überspringt `26-catalog` nur den Katalog mit Hinweis und prüft die Fixtures weiter (`*.catalog.json` müssen bestehen, `invalid-*.json` müssen abgelehnt werden). Mit `REQUIRE_CATALOG=1` ist ein fehlender Katalog ein Fehler; Release und CI vor einem Release setzen diese Variable. Liegt der Katalog vor, wird er stets streng geprüft.
- Guards sind heuristisch; eine Zeile kann mit `// guard-ignore: <Grund>` ausgenommen werden, der Reviewer prüft jede Ausnahme.

## Änderung Release 2 (angenommen, Freigabe 1 PO, 2026-12-10)

### Befund: Service Worker in Playwright-WebKit (geprüft 2026-12-09, Playwright 1.63.0, WebKit 26.6 im Container)
WebKit ist inzwischen auch im Container vorhanden (`/opt/pw-browsers/webkit-2359`); die Annahme „WebKit fehlt lokal“ gilt nicht mehr. Eine Probe mit minimalem Service Worker ergab:

| Prüfung | WebKit | Chromium |
|---|---|---|
| `navigator.serviceWorker`, Registrierung, `ready`, Seite wird gesteuert | ja | ja |
| Cache Storage und IndexedDB | ja | ja |
| `context.setOffline(true)`, dann Neuladen oder neue Seite | **scheitert** („internal error“), auch für vorgehaltene Dateien | Service Worker antwortet |
| `page.route('**/*', r => r.abort())` | **scheitert** („Blocked by Web Inspector“) | Service Worker antwortet |
| Testserver beendet bzw. Verbindung getrennt, dann Neuladen oder Deep Link in neuer Seite | Service Worker antwortet | Service Worker antwortet |
| `newContext({ serviceWorkers: 'block' })` | Worker steuert nie | Worker steuert nie |

### Entscheidung
- **Offline-E2E in beiden Engines über einen steuerbaren Testserver** `e2e/support/app-server.ts` (Node, ohne Abhängigkeit): liefert `dist/` mit den Headern aus `dist/_headers`, eigener Port je Test, Schalter `setNetwork('down')` (jede Verbindung sofort trennen), Katalog-Modi (Inhalt ersetzen, HTTP-Status, hängen, mitten im Body abbrechen) und eine geänderte `sw.js` (neue App-Version). `context.setOffline()` und `page.route()` sind in Offline-Tests verboten (Guard in Stufe 15, Regel G15 für `e2e/offline-*.spec.ts`).
- **Standard für alle übrigen E2E-Tests:** `serviceWorkers: 'block'` in `playwright.config.ts`, damit Release-1-Tests (u. a. `page.route` für Ladefehler) unverändert und ohne gespeicherten Stand laufen. Offline-Tests schalten mit `test.use({ serviceWorkers: 'allow' })` und eigenem Server um. Jeder Test hat einen frischen Browser-Kontext und damit leeren Speicher (Voraussetzung für US-001 AK-5, US-003 AK-9 „kein gespeicherter Stand“).
- **WebKit lokal vor jedem Push** (Arbeitsweise-Gate): `E2E_REQUIRE_WEBKIT=1 scripts/check.sh`. Lokal fehlender WebKit-Browser bleibt eine Warnung nur außerhalb dieses Gates.
- **Grenzen der Automatisierung:** Playwright-WebKit ist nicht iOS Safari. Nicht automatisch nachweisbar sind: Homescreen-App-Start im Flugmodus, Lebenszyklus „App im Umschalter beenden“ (US-008 AK-9), Löschen von Website-Daten durch iOS, VoiceOver. Für US-005 bis US-008 ist der **iPhone-Handtest Pflicht** und Teil der Definition of Done (Ergebnis im Plan bzw. in `docs/plan/STATUS.md`).
- **Zeitmessung offline (NFR-12):** E2E misst „Navigation bis Liste sichtbar“ ≤ 3 s bei getrenntem Netz und bei hängendem Katalog (US-006 AK-1, AK-6), in beiden Engines.

### Neue und geänderte Stufen
| Stufe | Änderung | Story |
|---|---|---|
| `15-guards.sh` | G11 Service-Worker- und Cache-APIs nur in `src/platform/`, `src/sw/`; G12 `src/sw/` importiert nur aus `src/sw/`; G13 kein `navigator.onLine` (bereits aktiv) · G14 Katalogtexte nur über `catalogText` (US-016) · G15 kein `setOffline`/`page.route` in Offline-E2E (US-005) | Architekt, US-016, US-005 |
| `25-i18n.sh` | alle Selbsttests `scripts/check.d/lib/*.test.mjs`; Freigabeprüfung bei Status `released` | US-012, US-013 |
| `26-catalog.sh` | Regelkennungen `DATA_RULES`, `invalid-rule-*`, `delivery-invalid-*`, Normsysteme | US-015, US-009 |
| `27-assets.sh` (neu) | Manifest-Symbole `any`/`maskable` getrennt, maskierbares Symbol randlos mit Schutzzone, `apple-touch-icon` quadratisch ohne Transparenz (PNG-Prüfung mit Node `zlib`, keine Abhängigkeit) | US-017 |
| `28-workflows.sh` (neu) | jede `uses:` in `.github/workflows/*.yml` mit 40-stelligem SHA (Datei und Zeile im Fehler) | US-017 |
| `40-build-size.sh` | bei vorhandenem `dist/sw.js`: `/sw.js` mit `no-cache`, CSP mit `worker-src 'self'`, kein `import` im Worker (bereits aktiv) | Architekt, US-005 |
| `50-e2e.sh` | unverändert; Offline-Specs `e2e/offline-*.spec.ts` laufen im selben Lauf | US-005 ff. |

**Actions pinnen (US-017):** manuell je Release (`git ls-remote --tags https://github.com/<owner>/<action>` → SHA, Versionskommentar `# v4.2.2`). Kein zusätzliches Werkzeug; Dependabot für `github-actions` wäre eine spätere Option (eigene Entscheidung).
