#!/usr/bin/env bash
# Shared helpers for scripts/check.d/*.sh (sourced, not executed).
# Convention (ADR-0006): stages that need the Node project skip with a notice as long as
# no package.json exists. Once package.json exists, skipping is no longer allowed.
# Never falsely green (US-019/AK-3): a command that fails unexpectedly aborts the stage with its status (set -e),
# the ERR trap names it. Expected non-zero statuses must be handled explicitly (|| true, if, grep_ok).
set -euEo pipefail
_abort_hint() { echo "  ✖ Abbruch: '$3' endete mit Status $1 (Zeile $2) – Stufe nicht vollständig gelaufen" >&2; }
trap '_abort_hint "$?" "$LINENO" "$BASH_COMMAND"' ERR
cd "$(dirname "${BASH_SOURCE[0]}")/../../.." || exit 1

skip() { echo "  ⏭  übersprungen: $*"; exit 0; }
fail() { echo "  ✖ $*" >&2; exit 1; }

# grep that tolerates "no match" (1) but aborts on real errors (>= 2: bad option, unreadable file, missing tool).
grep_ok() {
  local rc=0
  grep "$@" || rc=$?
  [ "$rc" -le 1 ] || fail "grep endete mit Status $rc (Aufruf: grep $*)"
  return 0
}

# run_expect <end-marker> <message> <command...>: runs a check CLI and requires its success line in the output,
# so a CLI that silently does nothing (exit 0 without work) never counts as green (US-019/AK-3).
run_expect() {
  local marker=$1 msg=$2 out rc=0
  shift 2
  out=$("$@") || rc=$?
  [ -z "$out" ] || echo "$out"
  [ "$rc" -eq 0 ] || fail "$msg"
  case "$out" in
    *"$marker"*) ;;
    *) fail "$msg – Prüfung hat ihre Erfolgsmeldung nicht ausgegeben (\"$marker\"), nicht vollständig gelaufen" ;;
  esac
}

# Skip the stage while the Node project does not exist yet.
require_node_project() {
  [ -f package.json ] || skip "noch kein package.json (Gerüst folgt in US-001/T1)"
  [ -d node_modules ] || fail "node_modules fehlt – zuerst 'npm ci' ausführen (bzw. scripts/worktree-setup.sh im Worktree)"
}

# Run a locally installed tool (never download implicitly).
run_bin() { npx --no-install "$@"; }
