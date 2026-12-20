#!/usr/bin/env bash
# Stage 30: Vitest unit/component tests incl. NFR-06 timing test, coverage >= 80 % (quality goal 2).
# Worker limit and testTimeout are configured centrally in vitest.config.ts.
source "$(dirname "$0")/lib/common.sh"
require_node_project
COVERAGE_MIN=${COVERAGE_MIN:-80}
run_bin vitest run --coverage \
  --coverage.thresholds.lines="$COVERAGE_MIN" --coverage.thresholds.statements="$COVERAGE_MIN" \
  --coverage.thresholds.functions="$COVERAGE_MIN" --coverage.thresholds.branches="$COVERAGE_MIN" \
  || fail "Unit-Tests rot oder Abdeckung < ${COVERAGE_MIN} %"
