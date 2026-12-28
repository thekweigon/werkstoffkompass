#!/usr/bin/env bash
# Stage 26: catalog contract (ADR-0002, ADR-0006, NFR-11): JSON Schema validation (ajv, draft 2020-12)
# plus semantic data-quality rules for the demo catalog and the test fixtures.
# The demo catalog public/data/catalog.json is delivered later by an external team
# (docs/data/katalog-liefervertrag.md). Until then the catalog is skipped with a notice and only
# the fixtures are checked. REQUIRE_CATALOG=1 (release / CI before a release) makes a missing
# catalog an error.
source "$(dirname "$0")/lib/common.sh"
if [ "${REQUIRE_CATALOG:-0}" = "1" ] && [ ! -f public/data/catalog.json ]; then
  fail "Katalog fehlt: public/data/catalog.json (REQUIRE_CATALOG=1; Lieferung durch externes Team, siehe docs/data/katalog-liefervertrag.md)"
fi
[ -f public/data/catalog.json ] || [ -f schemas/catalog/v1/catalog.schema.json ] \
  || skip "noch kein Katalog/Schema (folgt in US-001/T2)"
require_node_project
node --test --test-reporter=dot scripts/check.d/lib/catalog-check.test.mjs >/dev/null 2>&1 \
  || { node --test scripts/check.d/lib/catalog-check.test.mjs; fail "Selbsttest der Katalogprüfung fehlgeschlagen (Regelkennungen/Fixtures)"; }
run_expect "Katalogprüfung vollständig gelaufen" "Katalog oder Fixtures verletzen Schema oder Datenregeln" node scripts/check.d/lib/catalog-check.mjs
