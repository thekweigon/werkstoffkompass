#!/usr/bin/env bash
# Stage 25: translation completeness (NFR-09, US-004/AK-6), placeholders, stale translations,
# catalog texts (groups, element names) in every language. Pure Node, no npm packages needed.
# Also runs the self-tests of the French review list (US-012) and of the release gate (US-013).
source "$(dirname "$0")/lib/common.sh"
node --test --test-reporter=dot scripts/check.d/lib/i18n-*.test.mjs scripts/check.d/lib/doc-check.test.mjs >/dev/null 2>&1 \
  || { node --test scripts/check.d/lib/i18n-*.test.mjs scripts/check.d/lib/doc-check.test.mjs; fail "Selbsttest der i18n-Prüfung fehlgeschlagen"; }
[ -d src/i18n/locales ] || skip "noch keine Übersetzungsdateien unter src/i18n/locales"
# Includes the release gate: status released needs a matching approval note (US-013/AK-1, AK-2, AK-6).
run_expect "Übersetzungen vollständig und aktuell" "Übersetzungen unvollständig, veraltet oder Freigabe fehlt" node scripts/check.d/lib/i18n-check.mjs
# After the release the documentation must not call French beta any more (US-013/AK-5); no effect before.
run_expect "Doku ohne Beta-Aussage" "Doku nennt Französisch Beta, obwohl der Status released ist" node scripts/check.d/lib/doc-check.mjs
