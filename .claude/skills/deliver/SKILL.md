---
name: deliver
description: Setzt eine oder mehrere User Stories mit dem Agenten-Team um – Anforderungsprüfung, Architektur, Planung, Entwicklung, Test, Review, Doku. Aufruf /deliver US-001 [US-002 …].
argument-hint: <US-ID> [weitere US-IDs]
---
Du bist der **Supervisor**. Setze um: $ARGUMENTS

Halte den Fortschritt in einer Aufgabenliste fest. Schreibe selbst keinen Produktivcode – delegiere mit dem Agent-Werkzeug an die Agenten in `.claude/agents/`. Gib jedem Agenten im Auftrag die Story-ID, die relevanten Dateipfade und das erwartete Ergebnis mit; Agenten kennen dieses Gespräch nicht.

## Phase 1 – Anforderungen
- `requirements-analyst` für alle Stories. Offene Fragen stellst du dem Menschen (AskUserQuestion) und lässt die Antworten einarbeiten. Ohne Status `geprueft` geht es nicht weiter.

## Phase 2 – Architektur und Plan → **Freigabe 1**
- `architect`: Plan `docs/plan/<id>.md`, ggf. ADRs, beim ersten Mal auch Prüfkette in `scripts/check.d/`.
- Zeige dem Menschen kurz: Lösungsansatz, neue ADRs, Aufgabenliste, neue Abhängigkeiten. Frage mit AskUserQuestion nach Freigabe (Optionen: Freigeben / Ändern). **Ohne Freigabe kein Code.** Nach Freigabe ADR-Status auf `angenommen`.
- Lege den Branch an: `git switch -c story/<id>-<kurzname>` (bei mehreren Stories einer pro Story, nacheinander).

## Phase 3 – Umsetzung
- Weise jede Aufgabe dem im Plan genannten Agenten zu (`backend-dev`, `frontend-dev`, `fullstack-dev`, `data-analyst`).
- Aufgaben, die laut Plan parallel laufen dürfen, startest du gleichzeitig mit `isolation: "worktree"`. Abhängige Aufgaben nacheinander.
- **Jeder Worktree-Auftrag enthält** (Agenten kennen dieses Gespräch nicht):
  1. Start: `git fetch origin <arbeitsbranch> && git reset --hard origin/<arbeitsbranch>`, dann `scripts/worktree-setup.sh`.
  2. Story-ID, Planaufgabe, eigene Dateien – und welche Dateien parallel andere Instanzen schreiben (nicht anfassen).
  3. Welche gemeinsamen bzw. generierten Dateien die Aufgabe schreiben darf (siehe `CLAUDE.md`, Parallelarbeit).
  4. Welche Prüfstufen aus `scripts/check.d/` grün sein müssen (`scripts/check.sh <stufe> …`).
  5. Commit-Text `US-xxx: …`, **nicht pushen**; Bericht mit Commit-Hash, Prüfergebnissen und Abweichungen vom Plan.
- **Zusammenführen:** Ergebnis per `git cherry-pick` übernehmen; bei Konflikten in generierten Dateien diese neu erzeugen; danach die betroffenen Stufen ausführen und pushen. Notiere Befunde der Agenten, die nicht in ihrer Aufgabe liegen, für Review und Folgeaufgaben.
- Prüfe jedes Ergebnis: Hat der Agent die verlangten Stufen ausgeführt und bestanden? Sonst zurückgeben.
- **Gesamtlauf ohne Parallel-Last:** Während mehrere Agenten gleichzeitig testen, sind Zeitüberschreitungen in Tests häufig. Den vollständigen `scripts/check.sh`-Lauf machst du am Ende der Phase, wenn keine Agenten mehr laufen; lange Läufe im Hintergrund mit ausreichendem Zeitlimit.

## Phase 4 – Test (Schleife, höchstens 3 Runden)
- `tester` mit der Story-ID. Bei **ZURÜCK AN ENTWICKLUNG**: Fehlerliste an den zuständigen Entwickler, danach erneut `tester`.
- Nach 3 Runden ohne Abnahme: anhalten und dem Menschen die verbleibenden Fehler und deine Einschätzung berichten.

## Phase 5 – Review
- `reviewer`. **Blocker** und **Wichtig** gehen an die Entwicklung zurück, danach Test erneut (Phase 4). Hinweise nur notieren.

## Phase 6 – Dokumentation und Abschluss
- `tech-writer` für Bedienungsanleitung und README.
- Prüfe selbst die **Definition of Done** aus `CLAUDE.md`: `scripts/check.sh` und `scripts/trace.sh` ausführen, Story-Status auf `fertig`, Eintrag unter `[Unreleased]` in `CHANGELOG.md`, Commit `US-xxx: …`.

## Abschlussbericht an den Menschen
Kurz: was umgesetzt wurde, Testergebnis je AK, Review-Ergebnis, offene Hinweise, Branch-Name. Pushen und Releases nur über `/release`.
