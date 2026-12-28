# Standard technologies

> English version of [`docs/architecture/tech-radar.md`](../../architecture/tech-radar.md). The German file is the source.

The architect chooses from this list; deviations only with an ADR.

| Type of project | Standard |
|---|---|
| Web frontend | TypeScript, React + Vite, Tailwind CSS · Tests: Vitest, Playwright (E2E, a11y with axe) |
| Backend / API | Python 3.13 + FastAPI, managed with `uv` · Tests: pytest, pytest-cov, pytest-xdist (parallel, `-n auto`) · Lint: ruff, mypy |
| Alternative backend in TS | Node.js LTS + Fastify · Tests: Vitest |
| Database | SQLite (start, local) → PostgreSQL (production) · Migrations: Alembic or Drizzle |
| Data analysis | Python, polars, DuckDB, Jupyter · Data quality: pandera |
| Container | Dockerfile + compose (locally with Colima) |
| CI | GitHub Actions, calls `scripts/check.sh` |
| Multiple languages | German as the source; one catalog per language (JSON), language registry with delivery status, check for outdated translations in the check chain · decide early by ADR |

## Local operation (fallback without the cloud)

Start with `bin/claude-local`. Model `qwen3-coder-64k` via Ollama.

**Works well:** individual, clearly defined tasks (one function, one test, documentation text), explaining code, small refactorings, confidential code.

**Limits:**
- Context of 64,000 tokens instead of up to 1 million: large codebases and long sessions do not fit; Claude Code compacts more often.
- Much weaker at architecture, multi-step planning and debugging across many files.
- Tool calls are less reliable; agents get stuck more often.
- No parallel team: all agents share one model on one GPU and practically run one after the other.
- No web search, no cloud connectors.
- No automatic switch in the middle of a session: fallback = new session with `bin/claude-local`.

**Recommendation:** In fallback mode, use `/deliver` only for small stories with a clear plan; catch up on architecture and release approval with Claude.
