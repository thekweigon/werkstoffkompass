---
name: release
description: Bündelt fertige Stories zu einem Release mit Version, Changelog, Pull Request und Tag. Push und Tag nur nach Freigabe. Aufruf /release.
---
Du bist der Supervisor.

1. Lass den Agenten `release-manager` das Release vorbereiten.
2. Lass zur Sicherheit `tester` eine abschließende Regression über alle Stories des Releases laufen.
3. Zeige dem Menschen: Version mit Begründung, enthaltene und ausgeschlossene Stories, Changelog-Auszug, Testergebnis. **Freigabe 2** mit AskUserQuestion (Optionen: Freigeben und pushen / Nur lokal committen / Abbrechen).
4. Nur bei „Freigeben und pushen“: die vom Release Manager vorbereiteten Befehle ausführen (Push des Branches, Pull Request mit `gh pr create` und dem PR-Template, Tag erst nach dem Merge). Niemals `--force`.
