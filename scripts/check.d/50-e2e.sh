#!/usr/bin/env bash
# Stage 50: Playwright E2E + a11y (axe, WCAG 2.2 AA) + touch-target geometry against `vite preview`.
# Projects (playwright.config.ts): webkit-iphone (NFR-08, authoritative) and chromium-iphone (fallback).
# WebKit missing: locally -> run chromium-iphone only with a warning; in CI (CI=true) or with
# E2E_REQUIRE_WEBKIT=1 -> fail (ADR-0006).
source "$(dirname "$0")/lib/common.sh"
require_node_project
[ -f playwright.config.ts ] || fail "playwright.config.ts fehlt"
ls e2e/*.spec.ts >/dev/null 2>&1 || skip "noch keine E2E-Tests unter e2e/"
# rebuild only if sources are newer than the last build
if [ ! -f dist/index.html ] || [ -n "$(find src public index.html -newer dist/index.html -print -quit 2>/dev/null)" ]; then
  run_bin vite build --logLevel warn || fail "Build fehlgeschlagen"
fi
# free port per run, so parallel worktrees do not collide (playwright.config.ts reads E2E_PORT)
E2E_PORT=${E2E_PORT:-$(node -e "const s=require('net').createServer();s.listen(0,()=>{console.log(s.address().port);s.close()})")}
export E2E_PORT
projects=(--project=chromium-iphone)
if node -e "const fs=require('fs');const {webkit}=require('@playwright/test');process.exit(fs.existsSync(webkit.executablePath())?0:1)" 2>/dev/null; then
  projects+=(--project=webkit-iphone)
elif [ "${CI:-}" = "true" ] || [ "${E2E_REQUIRE_WEBKIT:-}" = "1" ]; then
  fail "WebKit-Browser fehlt (npx playwright install --with-deps webkit) – in CI Pflicht (NFR-08)"
else
  echo "  ⚠ WebKit nicht installiert: nur chromium-iphone läuft. NFR-08 gilt erst mit CI-Lauf (WebKit) als nachgewiesen."
fi
run_bin playwright test "${projects[@]}" --reporter=line || fail "E2E/a11y-Tests rot"
