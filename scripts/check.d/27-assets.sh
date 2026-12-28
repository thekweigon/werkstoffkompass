#!/usr/bin/env bash
# Stage 27: app icons (ADR-0007, US-017/AK-2..AK-4): separate maskable icons in the manifest, safe zone of the
# maskable PNGs, apple-touch-icon regression. Pure Node (zlib), no npm packages needed.
source "$(dirname "$0")/lib/common.sh"
node --test --test-reporter=dot scripts/check.d/lib/asset-check.test.mjs >/dev/null 2>&1 \
  || { node --test scripts/check.d/lib/asset-check.test.mjs; fail "Selbsttest der Symbolprüfung fehlgeschlagen"; }
[ -f public/manifest.webmanifest ] || skip "noch kein Manifest"
run_expect "Symbole und Manifest ohne Befund" "Symbole oder Manifest verletzen die Regeln (ADR-0007)" node scripts/check.d/lib/asset-check.mjs
