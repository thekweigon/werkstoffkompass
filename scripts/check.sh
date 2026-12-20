#!/usr/bin/env bash
# Qualitäts-Gate: führt alle Prüfungen aus scripts/check.d/ in Namensreihenfolge aus.
#   scripts/check.sh            alle Stufen
#   scripts/check.sh 10 30      nur Stufen, deren Dateiname mit einem der Muster beginnt (z. B. 10-lint.sh)
#   scripts/check.sh --list     Stufen auflisten
# CHECK_DIR overrides the stage directory (self-test, US-019/AK-3); default: scripts/check.d.
# Never falsely green (US-019/AK-3): every stage runs as its own bash process and must source lib/common.sh
# (set -e + ERR trap: an unexpectedly failing command aborts the stage with a status != 0). A stage without
# that source line, an abort or a status != 0 counts as failed; only a deliberate skip (exit 0) stays allowed.
# Compatible with bash 3.2 and BSD tools (macOS), checked by stage 16.
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
shopt -s nullglob
CHECK_DIR=${CHECK_DIR:-scripts/check.d}
checks=("$CHECK_DIR"/*.sh)
if [ ${#checks[@]} -eq 0 ]; then
  echo "check.sh: keine Prüfungen konfiguriert (der Architekt legt sie in scripts/check.d/ an)."
  exit 0
fi
if [ "${1:-}" = "--list" ]; then
  for c in "${checks[@]}"; do basename "$c"; done
  exit 0
fi
selected=()
for c in "${checks[@]}"; do
  name=$(basename "$c")
  if [ $# -eq 0 ]; then selected+=("$c"); continue; fi
  for pattern in "$@"; do
    case "$name" in "$pattern"*) selected+=("$c"); break ;; esac
  done
done
if [ ${#selected[@]} -eq 0 ]; then
  echo "check.sh: keine Stufe passt zu: $*" >&2
  exit 2
fi
failed=()
for c in "${selected[@]}"; do
  echo "▶ $(basename "$c")"
  start=$SECONDS
  has_source=0
  while IFS= read -r stage_line; do
    case "$stage_line" in
      "source "*lib/common.sh* | ". "*lib/common.sh*) has_source=1 ;;
    esac
  done <"$c" || true
  if [ "$has_source" -eq 0 ]; then
    echo "  ✖ Stufe bindet lib/common.sh nicht ein (kein Abbruchschutz)" >&2
    echo "  ❌ fehlgeschlagen (Abbruchschutz fehlt)"; failed+=("$(basename "$c")"); continue
  fi
  rc=0
  bash "$c" || rc=$?
  if [ "$rc" -eq 0 ]; then echo "  ✅ ok ($((SECONDS - start)) s)"
  else echo "  ❌ fehlgeschlagen oder abgebrochen (Status $rc, $((SECONDS - start)) s)"; failed+=("$(basename "$c")"); fi
done
if [ ${#failed[@]} -gt 0 ]; then
  echo "Qualitäts-Gate NICHT bestanden: ${failed[*]}" >&2
  exit 1
fi
if [ $# -eq 0 ]; then echo "Qualitäts-Gate bestanden."; else echo "Ausgewählte Stufen bestanden (kein vollständiger Lauf)."; fi
