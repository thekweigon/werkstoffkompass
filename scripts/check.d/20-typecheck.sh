#!/usr/bin/env bash
# Stage 20: TypeScript strict type check of app, tests and configs (tsconfig project references, noEmit).
source "$(dirname "$0")/lib/common.sh"
require_node_project
run_bin tsc -b --pretty false || fail "Typfehler"
