---
id: US-019
titel: Prüfkette läuft auf macOS und meldet nie falsch grün
feature: F-05
prioritaet: muss
status: zurueckgestellt
nfr: [NFR-07, NFR-08]
---

# US-019: Prüfkette läuft auf macOS und meldet nie falsch grün

**Als** Team **möchte ich**, dass `scripts/check.sh` auf einem Mac mit der vorinstallierten Shell genauso prüft wie unter Linux und bei einem Abbruch rot meldet, **damit** eine Auslieferung vom Mac (Rückfall nach ADR-0010/ADR-0011) sich nie auf eine Prüfung verlässt, die gar nicht gelaufen ist.

## Anlass
Befund vom 2026-12-12 (Prüflauf auf dem Mac des PO): Stufe 15 (`scripts/check.d/15-guards.sh`) nutzt `mapfile`. Die vorinstallierte bash 3.2 von macOS kennt diesen Befehl nicht. Die Dateiliste bleibt dann leer, jede Regel gilt als bestanden, und die Stufe meldet „Guards G1–G15 ohne Befund ✅“. Unter Linux (Container, CI) tritt der Fehler nicht auf.

## Akzeptanzkriterien
- **AK-1:** **Gegeben** eine temporäre Kopie des Projekts mit einem absichtlichen Verstoß gegen eine Guard-Regel, **wenn** Stufe 15 läuft, **dann** meldet sie rot und nennt die Regel (Positivkontrolle).
- **AK-2:** **Gegeben** `src/` enthält Quelldateien, **wenn** die von einer Guard-Regel ermittelte Dateiliste trotzdem leer bleibt, **dann** meldet Stufe 15 rot mit Hinweis auf die leere Liste, statt die Regel als bestanden zu werten.
- **AK-3:** **Gegeben** eine Prüfstufe bricht unerwartet ab (unbekannter Befehl, Syntaxfehler, nicht lesbare Datei, ein Werkzeug endet mit Fehlerstatus), **wenn** `scripts/check.sh` läuft, **dann** meldet diese Stufe ❌ mit Hinweis auf den Abbruch, `check.sh` endet mit Exit ≠ 0, und keine Stufe meldet „ohne Befund“ oder ✅, wenn sie nicht vollständig gelaufen ist. Bewusstes Überspringen nach ADR-0006 (`skip`, „übersprungen“) bleibt erlaubt. Geprüft per Selbsttest: `check.sh` lässt sich auf ein temporäres Stufenverzeichnis richten (z. B. Variable `CHECK_DIR`); dort liegen Stufen mit den genannten Abbrüchen; zusätzlich laufen die echten Stufen 10 und 15 mit einem Ersatzwerkzeug im `PATH`, das scheitert (z. B. `grep` mit Exit 2), und melden rot. Den Mechanismus (z. B. `set -e`/ERR-Trap in `common.sh` oder Endemarker) legt der Architekt fest.
- **AK-4:** **Gegeben** die Shell-Skripte der Prüfkette und der Auslieferung unter `scripts/` (ohne `node_modules`), **wenn** `scripts/check.sh` läuft, **dann** schlägt eine Prüfung fehl, sobald ein Skript eines der folgenden Konstrukte enthält, und nennt Datei, Zeile und Konstrukt:
  - Bash ab Version 4: `mapfile`, `readarray`, `declare -A`, `local -A`, `declare -n`, `local -n`, `${var,,}`, `${var,}`, `${var^^}`, `${var^}`, `${var@…}`, `;&`, `;;&`, negative Array-Indizes (`${a[-1]}`), `coproc`, `wait -n`, `$EPOCHSECONDS`, `$EPOCHREALTIME`, `|&`, `&>>`.
  - GNU-spezifisch: `xargs -r`, `sed -i` ohne direkt angehängtes Suffix (auch `sed -i ''`, das nur BSD-sed versteht, und `--in-place`), `grep -P`, `grep -z`, `find -printf`, `readlink -f`, `date -d`, `stat -c`, `sort -V`, `head -n -N`, `sha256sum`, `timeout`, `tac`.
  - Eine Ausnahme ist nur mit dem Kommentar `# compat-ignore: <Grund>` in derselben Zeile möglich; ein leerer Grund schlägt fehl. Die Prüfung nimmt ihre eigene Musterliste aus. Ob sie eine eigene Stufe wird oder Stufe 15 erweitert, legt der Architekt fest.
- **AK-5:** **Gegeben** ein Selbsttest mit temporären Skripten, **wenn** die Prüfung aus AK-4 läuft, **dann** erkennt sie jedes Konstrukt der Liste einzeln und lässt zulässige Schreibweisen durch (z. B. `while read`-Schleife statt `mapfile`, `sed -i.bak` als einzige auf beiden Systemen lauffähige Form, `shasum -a 256`).
- **AK-6:** **Gegeben** die Entwicklerdoku (README, Abschnitt Prüfkette), **wenn** jemand die Prüfkette lokal auf macOS ausführen will, **dann** findet er dort die Voraussetzungen (vorinstallierte bash 3.2 genügt, benötigte Werkzeuge), die bekannte Abweichung der WebKit-Simulation auf macOS (native Auswahlfelder 25 px hoch, Touch-Ziel-Tests dort rot) und die Regel, welcher Lauf für Push und Auslieferung maßgeblich ist (siehe Hinweise). Prüfung per Review.
- **AK-7:** **Gegeben** US-019 ist umgesetzt, **wenn** der PO `scripts/check.sh` auf dem Mac mit der vorinstallierten Shell ausführt, **dann** laufen alle Stufen vollständig, keine meldet falsch grün, und die einzigen roten Ergebnisse sind die in der Entwicklerdoku (AK-6) namentlich aufgeführten bekannten Fehler der WebKit-Simulation auf macOS (Ausnahmeliste mit Testnamen und Grund). Handtest des PO.

## Hinweise / offene Fragen
- Größe S, an der Grenze zu M (AK-3). Keine neue Abhängigkeit; keine Änderung am Produktcode.
- Ein echter Lauf unter bash 3.2 ist im Linux-Container nicht verfügbar. Er ist **Handtest des PO** beim nächsten Prüflauf auf dem Mac (AK-7).
- **Entscheidung PO (2026-12-12):** Maßgeblich für Push und Auslieferung ist der vollständige grüne Lauf unter Linux (Container bzw. CI) auf **genau dem Commit**, der ausgeliefert wird. Bei jeder Auslieferung wird der Commit-Hash genannt, damit der PO ihn mit dem Mac-Build vergleichen kann. Nach US-019 muss auch der Mac-Lauf ohne falsches Grün durchlaufen; die bekannten WebKit-Fehler auf macOS bleiben als aufgeführte Ausnahme (AK-7). ADR-0006 („WebKit lokal vor jedem Push“) wird entsprechend präzisiert.
- Hinweise an den Architekten: ADR-0006 nennt Guards G1–G10, real sind es G1–G15.
- **Handtest AK-7 (PO, 2026-12-12):** Erster Mac-Lauf auf 4ed5bcb: Stufe 16 rot (Selbsttest deckte stillen Leerlauf der Prüfskripte über den Symlink `/var` → `/private/var` auf; behoben in 3225a8e). Zweiter Mac-Lauf auf 3225a8e: alle Stufen vollständig gelaufen, nur `50-e2e.sh` rot mit 21 Tests, alle aus der Ausnahmeliste im README; Unit-Tests 455/455 grün. Der Test `us-004-header-overflow` (320 px, 120 % Text) schwankt auf dem Mac zwischen de und fr. **AK-7 erfüllt.**
- Bezug: ADR-0006 (Prüfkette), ADR-0010/ADR-0011 (Auslieferung, Rückfall vom Mac), Qualitätsziel 1 (ausgeliefert wird nur Geprüftes).
- **Projektabschluss (Entscheidung PO, 2026-12-29):** Der Werkstoffkompass wird nicht weiterentwickelt und bleibt nur Begleit-Repo zum Buch. Die Story wird nicht weiter umgesetzt; Status `zurueckgestellt`.
