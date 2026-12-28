# Standard-Technologien

Der Architekt wählt hieraus; Abweichungen nur mit ADR.

| Projektart | Standard |
|---|---|
| Web-Frontend | TypeScript, React + Vite, Tailwind CSS · Tests: Vitest, Playwright (E2E, a11y mit axe) |
| Backend / API | Python 3.13 + FastAPI, verwaltet mit `uv` · Tests: pytest, pytest-cov, pytest-xdist (parallel, `-n auto`) · Lint: ruff, mypy |
| Alternativ Backend in TS | Node.js LTS + Fastify · Tests: Vitest |
| Datenbank | SQLite (Start, lokal) → PostgreSQL (Produktion) · Migrationen: Alembic bzw. Drizzle |
| Datenanalyse | Python, polars, DuckDB, Jupyter · Datenqualität: pandera |
| Container | Dockerfile + compose (lokal mit Colima) |
| CI | GitHub Actions, ruft `scripts/check.sh` |
| Mehrsprachigkeit | Deutsch als Quelle; Kataloge je Sprache (JSON), Sprachregister mit Lieferstand, Prüfung auf veraltete Übersetzungen in der Prüfkette · Entscheidung früh per ADR |

## Lokaler Betrieb (Fallback ohne Cloud)

Start mit `bin/claude-local`. Modell `qwen3-coder-64k` über Ollama.

**Geht gut:** einzelne, klar umrissene Aufgaben (eine Funktion, ein Test, Doku-Text), Code erklären, kleine Refactorings, vertraulicher Code.

**Grenzen:**
- Kontext 64 000 Tokens statt bis zu 1 Mio.: große Codebasen und lange Sitzungen passen nicht; Claude Code komprimiert häufiger.
- Deutlich schwächer bei Architektur, mehrstufiger Planung und Fehlersuche über viele Dateien.
- Werkzeugaufrufe weniger zuverlässig; Agenten bleiben öfter stecken.
- Kein paralleles Team: alle Agenten teilen sich ein Modell auf einer GPU und laufen praktisch nacheinander.
- Keine Websuche, keine Cloud-Konnektoren.
- Kein automatisches Umschalten mitten in einer Sitzung: Fallback = neue Sitzung mit `bin/claude-local`.

**Empfehlung:** Im Fallback nur `/deliver` für kleine Stories mit klarem Plan nutzen, Architektur und Release-Freigabe mit Claude nachholen.
