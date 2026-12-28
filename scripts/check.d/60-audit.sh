#!/usr/bin/env bash
# Stage 60: dependency scan NFR-02 / quality goal 3: no known high/critical vulnerabilities
# in runtime AND dev dependencies (supply chain of the build counts, ADR-0006).
source "$(dirname "$0")/lib/common.sh"
[ -f package.json ] || skip "noch kein package.json"
[ -f package-lock.json ] || fail "package-lock.json fehlt (reproduzierbare Installation nötig)"
npm audit --audit-level=high || fail "Abhängigkeiten mit Schwachstellen hoch/kritisch (npm audit)"
# Delivery tooling (Wrangler, ADR-0010, US-018/AK-11): own lockfile, audited as well.
if [ -f scripts/deploy/package-lock.json ]; then
  npm audit --prefix scripts/deploy --audit-level=high || fail "Auslieferungswerkzeug (scripts/deploy) mit Schwachstellen hoch/kritisch (npm audit)"
fi
