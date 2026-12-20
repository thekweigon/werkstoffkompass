#!/usr/bin/env bash
# Stage 29: delivery tooling (ADR-0010, US-018), offline: self-test of scripts/deploy (deploy.sh with a Wrangler
# stand-in, smoke.sh against a local test server), exact Wrangler version, lockfile, executable scripts.
source "$(dirname "$0")/lib/common.sh"
[ -d scripts/deploy ] || skip "kein scripts/deploy"
node --test --test-reporter=dot scripts/deploy/deploy-lib.test.mjs >/dev/null 2>&1 \
  || { node --test scripts/deploy/deploy-lib.test.mjs; fail "Selbsttest der Auslieferungsskripte fehlgeschlagen"; }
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
