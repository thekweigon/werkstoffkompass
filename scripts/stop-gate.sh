#!/usr/bin/env bash
# Stop-Hook: Gibt es nicht committete Code-Änderungen (außerhalb docs/), muss check.sh grün sein,
# bevor die Sitzung „fertig“ meldet. Exit 2 = Claude arbeitet weiter und sieht die Fehlermeldung.
input=$(cat)
echo "$input" | grep -q '"stop_hook_active"[[:space:]]*:[[:space:]]*true' && exit 0   # keine Endlosschleife
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0
changed=$(git status --porcelain | awk '{print $NF}' | grep -vE '^(docs/|CHANGELOG\.md|README\.md)' || true)
[ -z "$changed" ] && exit 0
if ! out=$(scripts/check.sh 2>&1); then
  echo "Qualitäts-Gate nicht bestanden – bitte beheben, bevor du abschließt:" >&2
  echo "$out" | tail -40 >&2
  exit 2
fi
exit 0
