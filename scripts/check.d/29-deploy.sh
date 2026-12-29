#!/usr/bin/env bash
# Stage 29: delivery tooling (ADR-0010, US-018), offline: self-test of scripts/deploy (deploy.sh with a Wrangler
# stand-in and temporary repositories, build id, smoke.sh against a local test server), exact Wrangler version,
# lockfile, executable scripts, manual for the delivery from the Mac (US-023).
source "$(dirname "$0")/lib/common.sh"
[ -d scripts/deploy ] || skip "kein scripts/deploy"
tests=(scripts/deploy/deploy-lib.test.mjs scripts/deploy/build-id.test.mjs scripts/deploy/deploy-sh.test.mjs
  scripts/check.d/lib/delivery-manual-check.test.mjs)
node --test --test-reporter=dot "${tests[@]}" >/dev/null 2>&1 \
  || { node --test "${tests[@]}"; fail "Selbsttest der Auslieferungsskripte fehlgeschlagen"; }
run_expect "Anleitung Auslieferung in Ordnung" "Anleitung Auslieferung vom Mac fehlerhaft" \
  node scripts/check.d/lib/delivery-manual-check.mjs
node -e "
  const p = JSON.parse(require('fs').readFileSync('scripts/deploy/package.json', 'utf8'));
  const v = (p.dependencies || {}).wrangler;
  process.exit(typeof v === 'string' && /^\d+\.\d+\.\d+\$/.test(v) ? 0 : 1);
" || fail "scripts/deploy/package.json: wrangler fehlt oder nicht in exakter Version (kein ^ oder ~)"
[ -f scripts/deploy/package-lock.json ] || fail "scripts/deploy/package-lock.json fehlt (npm install --prefix scripts/deploy)"
for s in deploy.sh smoke.sh; do
  [ -x "scripts/deploy/$s" ] || fail "scripts/deploy/$s ist nicht ausführbar (chmod +x)"
done
echo "  scripts/deploy: Selbsttest, Wrangler-Version und Lockfile in Ordnung"
