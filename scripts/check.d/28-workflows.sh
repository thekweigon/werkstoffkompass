#!/usr/bin/env bash
# Stage 28: CI supply chain (ADR-0008, ADR-0010, US-017/AK-1, AK-5, US-018/AK-7, AK-8, AK-10).
# Workflow guards in .github/workflows (rules W1 to W6, see scripts/check.d/lib/workflow-check.mjs):
# SHA pin, version comment, no pull_request_target/workflow_run, no write permissions, secrets only after
# needs: quality-gate, no ${{ in run: blocks. Also runs the offline self-test of the pin verification
# (scripts/deploy/verify-action-pins.mjs); the online check itself is not part of check.sh.
source "$(dirname "$0")/lib/common.sh"
node --test --test-reporter=dot scripts/check.d/lib/workflow-check.test.mjs scripts/deploy/verify-action-pins.test.mjs >/dev/null 2>&1 \
  || { node --test scripts/check.d/lib/workflow-check.test.mjs scripts/deploy/verify-action-pins.test.mjs; fail "Selbsttest der Workflow-Prüfung fehlgeschlagen"; }
run_expect "Workflows ohne Befund" "Workflow-Prüfung (W1–W6: Pin, Versionskommentar, Auslöser, Berechtigungen, Secrets, run-Blöcke) fehlgeschlagen (ADR-0008, ADR-0010)" node scripts/check.d/lib/workflow-check.mjs
