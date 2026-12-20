#!/usr/bin/env bash
# Stage 16: shell chain portability and "never falsely green" (US-019, ADR-0006): bash 3.2 / BSD compatible scripts
# (no bash-4 or GNU-only constructs under scripts/, ignore with "# compat-ignore: <reason>") and the self-tests of
# the check chain itself (guards positive control, empty file list, aborting stages, construct detection).
source "$(dirname "$0")/lib/common.sh"
node --test --test-reporter=dot scripts/check.d/lib/compat-check.test.mjs scripts/check.d/lib/check-chain.test.mjs >/dev/null 2>&1 \
  || { node --test scripts/check.d/lib/compat-check.test.mjs scripts/check.d/lib/check-chain.test.mjs; fail "Selbsttest der Prüfkette (Verträglichkeit, Abbruchschutz, Guards) fehlgeschlagen"; }
compat_out=$(node scripts/check.d/lib/compat-check.mjs scripts) || fail "Shell-Skripte enthalten bash-4- oder GNU-Konstrukte (macOS-Verträglichkeit, US-019)"
echo "$compat_out"
# End marker: the check must have run through (a silently skipped CLI run prints nothing)
case "$compat_out" in
  *"keine bash-4-/GNU-Konstrukte"*) ;;
  *) fail "Verträglichkeitsprüfung hat ihre Erfolgsmeldung nicht ausgegeben (nicht gelaufen?)" ;;
esac
