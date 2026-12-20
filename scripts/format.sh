#!/usr/bin/env bash
# Hook nach Write/Edit: formatiert die geänderte Datei, wenn ein passender Formatter im Projekt vorhanden ist.
# Bricht nie ab (Formatierung darf die Arbeit nicht blockieren).
f=$(sed -n 's/.*"file_path"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -1)
[ -n "$f" ] && [ -f "$f" ] || exit 0
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
case "$f" in
  *.py) [ -f pyproject.toml ] && command -v uv >/dev/null && uv run --quiet ruff format "$f" >/dev/null 2>&1 ;;
  *.ts|*.tsx|*.js|*.jsx|*.css|*.json|*.html) [ -x node_modules/.bin/prettier ] && node_modules/.bin/prettier --write "$f" >/dev/null 2>&1 ;;
esac
exit 0
