#!/usr/bin/env bash
# Stage 10: ESLint (incl. jsx-a11y) without warnings, Prettier formatting check. Quality goal 2.
source "$(dirname "$0")/lib/common.sh"
require_node_project
run_bin eslint . --max-warnings=0 || fail "ESLint meldet Verstöße"
run_bin prettier --check --log-level=warn --no-error-on-unmatched-pattern \
  "src/**/*.{ts,tsx,css,json}" "e2e/**/*.ts" "schemas/**/*.json" "public/**/*.{json,webmanifest}" \
  "*.config.{ts,js,mjs}" "index.html" || fail "Formatierung abweichend (npx prettier --write …)"
