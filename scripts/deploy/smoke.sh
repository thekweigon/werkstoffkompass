#!/usr/bin/env bash
# Smoke test of a delivered address (ADR-0010, US-018/AK-5, AK-6).
#   scripts/deploy/smoke.sh <url>      (or url in SMOKE_URL)
# Checks: "/" 200 with CSP (starts with the meta CSP from vite.config.ts, contains frame-ancestors 'none'),
# X-Frame-Options: DENY, X-Content-Type-Options: nosniff; /sw.js 200 with Cache-Control no-cache
# (only if dist/sw.js exists); /data/catalog.json 200 and valid. Retries because of edge propagation.
# Test hooks: SMOKE_ATTEMPTS (default 6), SMOKE_DELAY seconds (default 10), SMOKE_DIST (default dist).
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."

url=${1:-${SMOKE_URL:-}}
[ -n "$url" ] || { echo "  ✖ Aufruf: smoke.sh <url>" >&2; exit 2; }
url=${url%/}
attempts=${SMOKE_ATTEMPTS:-6}
delay=${SMOKE_DELAY:-10}
dist=${SMOKE_DIST:-dist}

meta_csp=$(sed -nE "s/^const CSP = \"(.*)\";$/\1/p" vite.config.ts)
[ -n "$meta_csp" ] || { echo "  ✖ CSP-Konstante in vite.config.ts nicht gefunden" >&2; exit 2; }

failures=()
bad() { failures+=("$1"); }

# Fetch headers of a path into $headers (CR removed, lower-cased names) and the status into $status.
fetch_headers() {
  headers=$(curl -sS -I --max-time 20 -D - -o /dev/null "$url$1" 2>&1 | tr -d '\r') || true
  status=$(printf '%s\n' "$headers" | sed -n '1s#^HTTP/[0-9.]* \([0-9]*\).*#\1#p')
}
# Value of header $1 (case-insensitive name), empty if missing.
header() {
  printf '%s\n' "$headers" | awk -v n="$(printf '%s' "$1" | tr 'A-Z' 'a-z')" '
    { i = index($0, ":"); if (i > 0 && tolower(substr($0, 1, i - 1)) == n) { v = substr($0, i + 1); sub(/^[ \t]+/, "", v); print v; exit } }'
}

run_checks() {
  failures=()
  fetch_headers /
  if [ "${status:-}" != "200" ]; then
    bad "/: Status ${status:-keiner} statt 200"
  else
    csp=$(header content-security-policy)
    case "$csp" in
      "$meta_csp"*) ;;
      *) bad "/: Content-Security-Policy fehlt oder beginnt nicht mit der Meta-CSP (vite.config.ts)" ;;
    esac
    case "$csp" in *"frame-ancestors 'none'"*) ;; *) bad "/: Content-Security-Policy ohne frame-ancestors 'none'" ;; esac
    [ "$(header x-frame-options | tr 'a-z' 'A-Z')" = "DENY" ] || bad "/: X-Frame-Options ist nicht DENY"
    [ "$(header x-content-type-options | tr 'A-Z' 'a-z')" = "nosniff" ] || bad "/: X-Content-Type-Options ist nicht nosniff"
  fi
  if [ -f "$dist/sw.js" ]; then
    fetch_headers /sw.js
    if [ "${status:-}" != "200" ]; then
      bad "/sw.js: Status ${status:-keiner} statt 200"
    else
      case "$(header cache-control | tr 'A-Z' 'a-z')" in *no-cache*) ;; *) bad "/sw.js: Cache-Control enthält kein no-cache" ;; esac
    fi
  fi
  body=$(curl -sS --max-time 20 -w '\n%{http_code}' "$url/data/catalog.json" 2>/dev/null) || body=$'\n000'
  code=${body##*$'\n'}
  body=${body%$'\n'*}
  if [ "$code" != "200" ]; then
    bad "/data/catalog.json: Status $code statt 200"
  elif ! printf '%s' "$body" | node -e "
      const c = JSON.parse(require('fs').readFileSync(0, 'utf8'));
      process.exit(c && typeof c.schemaVersion === 'string' && Array.isArray(c.groups) ? 0 : 1);" 2>/dev/null; then
    bad "/data/catalog.json: kein gültiger Katalog (JSON mit schemaVersion und groups erwartet)"
  fi
}

for ((i = 1; i <= attempts; i++)); do
  run_checks
  if [ ${#failures[@]} -eq 0 ]; then
    echo "  Rauchtest grün: $url (Versuch $i)"
    exit 0
  fi
  echo "  Rauchtest Versuch $i/$attempts: ${#failures[@]} Abweichung(en)" >&2
  [ "$i" -lt "$attempts" ] && sleep "$delay"
done
for f in "${failures[@]}"; do echo "  ✖ $f" >&2; done
echo "  ✖ Rauchtest rot: $url" >&2
exit 1
