# ADR-0013: Auslieferung nur passender Builds – Build-Kennung und Abgleich mit `main` von GitHub

- **Status:** angenommen (Freigabe 1 durch den PO, 2026-12-28)
- **Datum:** 2026-12-28
- **Bezug:** US-023 (Plan `docs/plan/US-023.md`), US-018, US-019, US-008; ergänzt ADR-0010 (Abschnitte „Wrangler-Angaben“ und „Notweg ohne Actions“) und ADR-0009 (Liste der nicht vorgehaltenen Dateien); NFR-02; Qualitätsziele 1 (Funktionale Eignung), 2 (Wartbarkeit), 3 (Sicherheit)

## Kontext
- Bei der Auslieferung von 0.3.0 am 2026-12-28 lud `scripts/deploy/deploy.sh` vom Mac zuerst den alten Build 0.2.0 hoch. Das Skript lädt jedes vorhandene `dist/` hoch und prüft nicht, zu welchem Commit es gehört. Außerdem lag der lokale Klon hinter GitHub, weil der Spiegel auf dem Mac verzögert ankommt (etwa 20 bis 40 Minuten über GitHub → Server → Mac).
- ADR-0010 setzt „ausgeliefert wird, was geprüft wurde“ voraus und nennt als Notweg einen direkten Aufruf `wrangler pages deploy` nach `wrangler login`. Dieser Weg umgeht jede Prüfung.
- `deploy.sh` baut nie selbst (ADR-0010, Entscheidung PO zu US-023). Die Prüfung muss also am fertigen `dist/` ansetzen.
- Die Versionskennung des Service Workers (`dist/sw.js`) ist ein Hash über die vorgehaltenen Dateien (ADR-0009). Jede neue Datei in dieser Liste, die sich je Commit ändert, löst bei jedem Commit einen Update-Hinweis aus (US-008). Das darf nicht passieren (US-023/AK-9).
- Story, Skripte, Tests und Anleitung sind öffentlich. Die Adresse des Repositorys, aus dem ausgeliefert wird, soll deshalb nirgends fest im Repository stehen.
- In GitHub Actions checkt der Job `deploy` den Stand selbst aus und hat keinen Zugang zum Nachholen (`persist-credentials: false`).

## Optionen

### A. Wo der Build an den Commit gebunden wird
| Option | Vorteile | Nachteile |
|---|---|---|
| **A1: Build-Kennung in `dist/`, `deploy.sh` vergleicht sie mit `git rev-parse HEAD`** | wirkt auf jedem Weg (Mac, Actions, Cloud), weil die Kennung mit dem Artefakt reist; kein zusätzlicher Workflow-Schritt; billig zu testen | ein kleines Build-Plugin und eine zusätzliche ausgelieferte Datei |
| A2: `deploy.sh` baut vor dem Upload selbst | kein veralteter Build möglich | widerspricht ADR-0010 (ausgeliefert wird das geprüfte Artefakt) und der Entscheidung PO; in Actions würde ungeprüft neu gebaut |
| A3: Prüfsummenprotokoll nach grüner Prüfkette (wie `gate.sh` in ADR-0011) | bindet auch an die grüne Prüfkette | auf dem Mac ist die Prüfkette nicht grün (bekannte WebKit-Abweichungen, US-019); Prüfkette vor der Auslieferung ist laut Story nicht Teil von US-023 |

### B. Form der Build-Kennung
| Option | Vorteile | Nachteile |
|---|---|---|
| **B1: Datei `dist/build-id.json` mit genau `commit`, `version`, `dirty`** | maschinenlesbar, mit Node ohne Abhängigkeit prüfbar; nicht im Precache (eine Zeile in `precache.ts`); hinter Access abrufbar | eine Datei mehr in `dist/` (unter 120 Byte) |
| B2: Meta-Tag oder Kommentar in `index.html` | keine neue Datei | `index.html` ist vorgehalten: jede Kennung ändert die Version in `sw.js` → Update-Hinweis bei jedem Commit (verletzt AK-9) |
| B3: Datei neben `dist/` (z. B. `.build-id` im Projektordner) | ändert `dist/` nicht | reist nicht mit dem Actions-Artefakt `dist` (AK-5 verlangt keinen zusätzlichen Schritt); Datei mit führendem Punkt wird von `upload-artifact` standardmäßig ausgelassen |

### C. Abgleich mit `main` von GitHub (nur Produktion außerhalb von Actions)
| Option | Vorteile | Nachteile |
|---|---|---|
| **C1: `git ls-remote --exit-code "$DEPLOY_MAIN_URL" refs/heads/main`, Vergleich mit `HEAD`** | fragt GitHub bei jedem Lauf frisch ab; schreibt keine Referenz, daher kann nie ein früher geholter Stand als Ersatz dienen; ein Fehler (kein Netz, kein Zugang, Branch fehlt) ergibt Exit ≠ 0 | sagt nicht, ob `HEAD` älter oder neuer ist (die Meldung nennt beide Commits; das genügt AK-13) |
| C2: `git fetch origin main` und Vergleich mit `origin/main` | bekanntes Vorgehen | `origin` kann ein verzögerter Spiegel sein – genau der Fehler vom 2026-12-28 |
| C3: `git fetch <url> main`, Vergleich mit `FETCH_HEAD` | holt auch die Objekte | `FETCH_HEAD` ist eine gespeicherte Datei; ein fehlerhaft behandelter Fehlschlag ließe einen alten Stand gelten |

### D. Woher `deploy.sh` die Adresse von GitHub kennt
| Option | Vorteile | Nachteile |
|---|---|---|
| **D1: Umgebungsvariable `DEPLOY_MAIN_URL` auf dem Mac (z. B. dauerhaft in `~/.zshrc`)** | gleiche Art wie alle übrigen Eingaben von `deploy.sh` (nur Umgebung, US-018); Regel „Konfiguration über Umgebungsvariablen“ (CLAUDE.md); in Tests ohne Eingriff in Git-Konfiguration setzbar; gilt für jeden Klon gleich | muss einmal eingerichtet werden; fehlt sie, bricht die Produktion ab (gewollt) |
| D2: Git-Konfiguration im Klon (`git config deploy.mainUrl …`) | dauerhaft je Klon | bei mehreren Klonen (Anlass der Story) je Klon nötig; Tests müssen globale und System-Konfiguration abschirmen |
| D3: nicht eingecheckte Datei im Projekt (z. B. `scripts/deploy/.local`) | dauerhaft je Klon | neue Konvention, `.gitignore` ändern, Gefahr des versehentlichen Eincheckens |
| D4: Adresse fest im Skript | nichts einzurichten | Repository-Adresse fest im Code (Vorgabe PO: keine Adresse im Code) |

## Entscheidung
**A1 + B1 + C1 + D1.**

1. **Build-Kennung.** `npm run build` schreibt `dist/build-id.json` mit genau drei Feldern, feste Reihenfolge, ohne Zeitstempel:
   `{"commit":"<40 Hex-Zeichen oder null>","version":"<package.json>","dirty":<true|false>}`.
   - `commit` aus `git rev-parse HEAD`. Ohne Git oder ohne Repository ist `commit` `null` und `dirty` `true`; der Build gelingt (US-023/AK-8).
   - `dirty` ist `true`, wenn `git status --porcelain` nicht leer ist oder fehlschlägt (im Zweifel „verändert“).
   - Die Datei steht nicht im Precache (`precache.ts`, Ausschlussliste aus ADR-0009 um `build-id.json` ergänzt). Die Version in `sw.js` bleibt damit gleich, solange sich keine App-Datei ändert. Der Service Worker reicht `/build-id.json` immer ans Netz durch, auch bei direktem Aufruf im Browser (`classify` → `passthrough` wie bei `sw.js`; korrigiert nach Review, 2026-12-28).
   - Format und Prüfung liegen in einem einzigen Modul ohne Abhängigkeiten (`scripts/deploy/build-id.mjs`), das Build-Plugin und `deploy.sh` gemeinsam nutzen.
2. **Prüfungen in `deploy.sh`** vor jedem Aufruf von Wrangler, ohne Notausgang:
   1. Git vorhanden und Arbeitskopie ist ein Repository, sonst Abbruch.
   2. `HEAD` ist ein 40-stelliger Hash, sonst Abbruch (ein fehlschlagender Prüfbefehl gilt nie als bestanden, US-019).
   3. Build-Kennung vorhanden und gültig, `commit` nicht `null` und gleich `HEAD`, sonst Abbruch mit Hinweis `npm run build`.
   4. Veränderte Arbeitskopie beim Ausliefern oder `dirty` in der Kennung: Produktion bricht ab, Vorschau warnt.
   5. **Außerhalb von Actions, nur Produktion:** `DEPLOY_MAIN_URL` muss gesetzt sein; `git ls-remote --exit-code` liefert den Hash von `refs/heads/main`; er muss gleich `HEAD` sein. Ein Release-Tag wird nicht verlangt.
   6. **In Actions** (`GITHUB_ACTIONS=true`): Schritt 5 entfällt; stattdessen muss `GITHUB_SHA` gleich `HEAD` sein. Die Prüfungen 1 bis 4 gelten unverändert.
3. **Wrangler-Angaben (ersetzt die Zeile in ADR-0010):** `--commit-hash` ist immer der geprüfte `HEAD` (auch ohne `GITHUB_SHA`). `--commit-dirty` ist `false`, wenn Kennung und Arbeitskopie unverändert sind, sonst `true`.
4. **Notweg ohne Actions (ersetzt den Satz in ADR-0010):** vom Mac nur über `scripts/deploy/deploy.sh` mit kontogebundenem Schlüssel und Account-ID aus der Umgebung, Schritt für Schritt nach `docs/manual/auslieferung-mac.md`. Ein direkter Aufruf von `wrangler pages deploy` oder `wrangler login` wird nicht mehr dokumentiert.
5. **Keine Adresse im Repository:** Code, Tests und Doku nennen für `DEPLOY_MAIN_URL` nur den Platzhalter `git@github.com:<owner>/<repo>.git`. Die Tests nutzen temporäre Repositories mit lokalem Bare-Remote, nie das Netz. Die Anleitung beschreibt die Variable als einmalige Einrichtung mit der SSH-Adresse des Repositorys auf GitHub und warnt davor, einen Spiegel oder lokalen Pfad einzutragen. `deploy.sh` nennt vor dem Upload die verwendete Adresse.

## Konsequenzen
- Ein veralteter oder fremder Build und ein veralteter Klon erreichen die Produktion nicht mehr. Das deckt den Fehler vom 2026-12-28 ab (Qualitätsziel 1).
- Keine neue Abhängigkeit, kein zusätzlicher Workflow-Schritt, keine Änderung an `ci.yml` (Qualitätsziele 2 und 3). Gebraucht werden nur `git` und `node`, beide ohnehin Voraussetzung.
- Jede Arbeitskopie braucht vor der Auslieferung `npm run build` auf genau dem ausgecheckten Commit. Nach einem Commit ohne App-Änderung (z. B. nur `docs/`) ist ein neuer Build nötig. Er ändert `sw.js` nicht, also erscheint kein Update-Hinweis.
- Die bestehenden Tests von `deploy.sh` (US-018) laufen künftig in temporären Repositories mit Build-Kennung.
- **Restrisiken:**
  - `DEPLOY_MAIN_URL` lässt sich auf eine falsche Quelle setzen (z. B. auf den Spiegel). Gegenmaßnahmen: Anleitung, Ausgabe der Adresse vor dem Upload. Eine Beschränkung auf `github.com` ist bewusst nicht eingebaut. Sie bräuchte eine Testumgehung im Skript, und die darf es laut Story nicht geben.
  - Wer auf dem Mac `GITHUB_ACTIONS=true` setzt, überspringt Schritt 5. Der Build muss trotzdem zu `HEAD` und `GITHUB_SHA` passen. Die Anleitung nennt das nicht.
  - Echte bash 3.2 läuft nur auf dem Mac. Unter Linux prüfen Stufe 16 (Verträglichkeit) und die Selbsttests mit fehlschlagendem `git`, der Handtest des PO bestätigt.
- **Querverweise (nachgetragen 2026-12-28):** [ADR-0010](0010-auslieferung-per-github-actions.md) trägt im Kopf den Hinweis „ergänzt durch ADR-0013“ und an den Zeilen „Weitere Wrangler-Angaben“ (Abschnitt 1) und „Notweg ohne Actions“ (Abschnitt 7) je einen Ersetzungsvermerk. [ADR-0009](0009-offline-und-aktualisierung.md) nennt `build-id.json` in der Ausschlussliste und im Abschnitt „Änderung (2026-12-28, ADR-0013, US-023)“. arc42 beschreibt den Ablauf in Abschnitt 7.2. US-018/AK-17 (3) beschreibt den Notweg seit der Entscheidung des PO vom 2026-12-28 über `deploy.sh` nach `docs/manual/auslieferung-mac.md`.
