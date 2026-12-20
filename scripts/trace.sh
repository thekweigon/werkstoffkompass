#!/usr/bin/env bash
# Rückverfolgbarkeit: Hat jedes Akzeptanzkriterium (US-xxx/AK-n) mindestens einen Test?
# Exit 1, wenn einer Story mit Status "fertig" Tests fehlen.
# Never falsely green (US-019/AK-3): any unexpected tool error aborts (exit != 0); the last line
# "trace-ende: <n> Stories" is the end marker that stage 70 requires.
set -euo pipefail
cd "$(dirname "$0")/.."
shopt -s nullglob
die() { echo "Fehler: $*" >&2; exit 1; }
# grep tolerating "no match" (1) but aborting on real errors (>= 2)
grep_ok() {
  local rc=0
  grep "$@" || rc=$?
  [ "$rc" -le 1 ] || die "grep endete mit Status $rc (Aufruf: grep $*)"
  return 0
}
test_list=$(git ls-files | grep_ok -Ei '(^|/)(tests?|e2e|__tests__)/|\.(test|spec)\.|_test\.|test_')
# Only files that exist in the working tree (tracked but deleted/renamed files are ignored); read line by line so
# names with spaces survive. The array is only expanded when it is non-empty (bash 3.2 + set -u).
test_files=()
while IFS= read -r tf; do
  if [ -n "$tf" ] && [ -f "$tf" ]; then test_files+=("$tf"); fi
done <<EOF_TESTS
$test_list
EOF_TESTS
gaps_done=0
stories=0
printf "%-8s %-10s %-6s %s\n" STORY STATUS AKs "OHNE TEST"
for f in docs/stories/US-*.md; do
  id=$(basename "$f" .md | grep_ok -oE '^US-[0-9]+')
  [ -n "$id" ] || die "keine Story-ID im Dateinamen: $f"
  status=$(grep_ok -m1 -E '^status:' "$f" | awk '{print $2}')
  [ -n "$status" ] || die "kein Status in $f"
  aks=$(grep_ok -oE '\*\*AK-[0-9]+' "$f" | tr -d '*' | sort -u)
  missing=""
  missing_count=0
  n=0
  for ak in $aks; do
    n=$((n + 1))
    found=0
    if [ ${#test_files[@]} -gt 0 ]; then
      rc=0
      grep -q "$id/$ak" "${test_files[@]}" || rc=$?
      case "$rc" in 0) found=1 ;; 1) ;; *) die "grep endete mit Status $rc beim Suchen von $id/$ak" ;; esac
    fi
    if [ "$found" -eq 0 ]; then missing="$missing $ak"; missing_count=$((missing_count + 1)); fi
  done
  shown=${missing# }
  printf "%-8s %-10s %-6s %s\n" "$id" "$status" "$n" "${shown:--}"
  stories=$((stories + 1))
  if { [ "$status" = "fertig" ] || [ "$status" = "released" ]; } && [ "$missing_count" -gt 0 ]; then gaps_done=1; fi
done
[ "$stories" -gt 0 ] || die "keine Stories unter docs/stories/ gefunden"
if [ $gaps_done -eq 1 ]; then echo "Fehler: Stories mit Status 'fertig' haben ungetestete Akzeptanzkriterien." >&2; exit 1; fi
echo "trace-ende: $stories Stories"
