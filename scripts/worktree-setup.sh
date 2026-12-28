#!/usr/bin/env bash
# Richtet einen Agenten-Worktree ein: verlinkt installierte Abhängigkeiten (node_modules, .venv)
# aus dem Haupt-Checkout, statt sie neu zu installieren. Im Haupt-Checkout selbst tut das Skript nichts.
# Die Links sind in .gitignore ausgeschlossen und werden nie committet.
set -euo pipefail
cd "$(dirname "$0")/.." || exit 1
here=$(pwd -P)
main=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
main=$(cd "$main" && pwd -P)
if [ "$here" = "$main" ]; then
  echo "worktree-setup: Haupt-Checkout, nichts zu tun."
  exit 0
fi
linked=0
while IFS= read -r dep; do
  rel=${dep#"$main"/}
  target="$here/$rel"
  if [ -e "$target" ] || [ -L "$target" ]; then continue; fi
  mkdir -p "$(dirname "$target")"
  ln -s "$dep" "$target"
  echo "worktree-setup: $rel → Haupt-Checkout"
  linked=$((linked + 1))
done < <(find "$main" -maxdepth 3 \( -name node_modules -o -name .venv \) -prune -type d -not -path "*/.claude/worktrees/*" 2>/dev/null)
echo "worktree-setup: $linked Verknüpfung(en) angelegt."
