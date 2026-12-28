#!/usr/bin/env bash
# Stage 40: production build and size budget NFR-05 (all delivered files, gzip -9, <= 500 KB).
# Plus hosting headers (ADR-0008): dist/_headers must exist and its CSP must contain the meta CSP
# from vite.config.ts, so header and meta policy cannot drift apart.
source "$(dirname "$0")/lib/common.sh"
require_node_project
run_bin vite build --logLevel warn || fail "Build fehlgeschlagen"
node scripts/check.d/lib/bundle-size.mjs dist "${BUNDLE_LIMIT_BYTES:-500000}" || fail "Größenbudget NFR-05 überschritten"
[ -f dist/_headers ] || fail "dist/_headers fehlt (public/_headers, ADR-0008)"
meta_csp=$(sed -nE "s/^const CSP = \"(.*)\";$/\1/p" vite.config.ts)
[ -n "$meta_csp" ] || fail "CSP-Konstante in vite.config.ts nicht gefunden"
header_csp=$(sed -nE 's/^[[:space:]]+Content-Security-Policy:[[:space:]]*(.*)$/\1/p' dist/_headers)
case "$header_csp" in
  "$meta_csp"*) ;;
  *) fail "CSP in public/_headers beginnt nicht mit der Meta-CSP aus vite.config.ts: '$meta_csp'" ;;
esac
case "$header_csp" in *"frame-ancestors 'none'"*) ;; *) fail "CSP-Header ohne frame-ancestors 'none'" ;; esac
echo "  _headers: CSP passt zur Meta-CSP"

# Service worker (ADR-0009, US-005/AK-7): only checked once the build emits dist/sw.js.
if [ -f dist/sw.js ]; then
  case "$header_csp" in *"worker-src 'self'"*) ;; *) fail "CSP ohne worker-src 'self' (ADR-0009)" ;; esac
  case "$meta_csp" in *"worker-src 'self'"*) ;; *) fail "Meta-CSP ohne worker-src 'self' (ADR-0009)" ;; esac
  sw_cache=$(awk '/^\/sw\.js[[:space:]]*$/ {f=1; next} /^[^[:space:]]/ {f=0} f && /Cache-Control:/ {sub(/^[[:space:]]*Cache-Control:[[:space:]]*/, ""); print}' dist/_headers)
  case "$sw_cache" in *no-cache*) ;; *) fail "_headers: /sw.js ohne 'Cache-Control: no-cache' (ADR-0009)" ;; esac
  sw_import_rc=0
  grep -qE '(^|[;}[:space:]])import([[:space:]]*[{("'"'"'*]|[[:space:]]+[a-zA-Z_$])|importScripts\(' dist/sw.js || sw_import_rc=$?
  case "$sw_import_rc" in
    0) fail "dist/sw.js enthält import/importScripts – der Service Worker muss eigenständig sein (ADR-0009, G12)" ;;
    1) ;;
    *) fail "grep auf dist/sw.js endete mit Status $sw_import_rc – Prüfung auf import/importScripts nicht durchgeführt" ;;
  esac
  echo "  sw.js: no-cache, worker-src 'self', eigenständig"
fi
