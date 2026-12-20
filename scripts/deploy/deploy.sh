#!/usr/bin/env bash
# Delivery of the tested dist/ to Cloudflare Pages (direct upload via Wrangler, ADR-0010, US-018).
# Input only via environment (never via workflow expressions in the script text):
#   CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID   required (values are never printed)
#   DEPLOY_BRANCH                                  required; "main" = production, anything else = preview
#   CREATE_PROJECT                                 "true" creates the project only if it does not exist
#   PAGES_PROJECT                                  default: werkstoffkompass
#   PAGES_EXPECTED_SUBDOMAIN                       default: derived as "<PAGES_PROJECT>.pages.dev"
#   GITHUB_SHA, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY set by GitHub Actions (optional)
# Test hooks: WRANGLER_BIN (default scripts/deploy/node_modules/.bin/wrangler), DEPLOY_DIST (default dist).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."

die() { echo "  ✖ $*" >&2; exit 1; }
warn() { echo "  ⚠ $*" >&2; }

# (1) Secrets and branch: name the missing variable, never its value (US-018/AK-13).
for var in CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID DEPLOY_BRANCH; do
  [ -n "${!var:-}" ] || die "Umgebungsvariable $var fehlt oder ist leer – Auslieferung abgebrochen (Repository-Secrets prüfen, docs/manual/hosting-cloudflare.md)"
done

PAGES_PROJECT=${PAGES_PROJECT:-werkstoffkompass}
PAGES_EXPECTED_SUBDOMAIN=${PAGES_EXPECTED_SUBDOMAIN:-$PAGES_PROJECT.pages.dev}
DEPLOY_DIST=${DEPLOY_DIST:-dist}
WRANGLER=${WRANGLER_BIN:-scripts/deploy/node_modules/.bin/wrangler}
LIB="node scripts/deploy/deploy-lib.mjs"
export WRANGLER_SEND_METRICS=false NO_COLOR=1

[ -x "$WRANGLER" ] || die "Wrangler fehlt ($WRANGLER) – zuerst 'npm ci --prefix scripts/deploy' ausführen"
[ -f "$DEPLOY_DIST/index.html" ] || die "$DEPLOY_DIST/index.html fehlt – das Artefakt 'dist' muss vorher heruntergeladen werden"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# Reads the project list; sets list_out and list_status.
read_project_list() {
  list_status=0
  list_out=$("$WRANGLER" pages project list 2>&1) || list_status=$?
}

# (2) Create the project only on request and only if it does not exist (US-018/AK-14).
if [ "${CREATE_PROJECT:-}" = "true" ]; then
  read_project_list
  [ "$list_status" -eq 0 ] || die "Projektliste nicht lesbar (Wrangler Exit $list_status) – Projekt wird nicht angelegt"
  if printf '%s' "$list_out" | $LIB subdomain "$PAGES_PROJECT" >/dev/null; then
    echo "  Projekt $PAGES_PROJECT existiert bereits – create_project ändert nichts."
  else
    echo "  Projekt $PAGES_PROJECT existiert nicht – wird angelegt."
    "$WRANGLER" pages project create "$PAGES_PROJECT" --production-branch main
  fi
fi

# (3) Subdomain check: production aborts before the upload, preview only warns (US-018/AK-12).
read_project_list
subdomain=""
if [ "$list_status" -eq 0 ]; then
  subdomain=$(printf '%s' "$list_out" | $LIB subdomain "$PAGES_PROJECT" || true)
fi
if [ "$subdomain" != "$PAGES_EXPECTED_SUBDOMAIN" ]; then
  msg="Subdomain des Projekts $PAGES_PROJECT ist '${subdomain:-nicht ermittelbar}', erwartet '$PAGES_EXPECTED_SUBDOMAIN' (Namenszusatz bei Neuanlage? ADR-0010, B2/B3)"
  if $LIB is-production "$DEPLOY_BRANCH"; then
    die "$msg – Produktions-Auslieferung abgebrochen, nichts hochgeladen"
  fi
  warn "$msg – Vorschau wird trotzdem ausgeliefert"
fi

# (4) Upload exactly the downloaded artifact; Wrangler never builds.
args=(pages deploy "$DEPLOY_DIST" --project-name "$PAGES_PROJECT" --branch "$DEPLOY_BRANCH" --commit-dirty=true)
[ -z "${GITHUB_SHA:-}" ] || args+=(--commit-hash "$GITHUB_SHA")
if $LIB is-production "$DEPLOY_BRANCH"; then echo "  Auslieferung: PRODUKTION (Branch main)"; else echo "  Auslieferung: Vorschau (Branch $DEPLOY_BRANCH)"; fi
"$WRANGLER" "${args[@]}" 2>&1 | tee "$work/deploy.log"

# (5) Read the real addresses from the output (never computed).
parsed=$($LIB parse-deploy <"$work/deploy.log") || die "Adresse der Auslieferung nicht aus der Wrangler-Ausgabe lesbar"
url=$(printf '%s\n' "$parsed" | sed -n 's/^url=//p')
alias_url=$(printf '%s\n' "$parsed" | sed -n 's/^alias_url=//p')
{
  echo "url=$url"
  echo "alias_url=$alias_url"
} >>"${GITHUB_OUTPUT:-/dev/null}"
{
  echo "### Auslieferung ($DEPLOY_BRANCH)"
  if $LIB is-production "$DEPLOY_BRANCH"; then echo "- Produktion: $PAGES_EXPECTED_SUBDOMAIN"; else echo "- Vorschau"; fi
  echo "- Adresse dieser Auslieferung: $url"
  [ -z "$alias_url" ] || echo "- Branch-Adresse: $alias_url"
} >>"${GITHUB_STEP_SUMMARY:-/dev/null}"
echo "  Ausgeliefert: $url"
