#!/usr/bin/env bash
# Delivery of the tested dist/ to Cloudflare Pages (direct upload via Wrangler, ADR-0010, US-018).
# Only a build that belongs to the checked out commit is uploaded (dist/build-id.json), production only when it is
# `main` of GitHub (ADR-0013, US-023). All checks run before the first Wrangler call; there is no way to skip them,
# and this script never builds.
# Input only via environment (never via workflow expressions in the script text):
#   CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID   required (values are never printed)
#   DEPLOY_BRANCH                                  required; "main" = production, anything else = preview
#   CREATE_PROJECT                                 "true" creates the project only if it does not exist
#   PAGES_PROJECT                                  default: werkstoffkompass
#   PAGES_EXPECTED_SUBDOMAIN                       default: derived as "<PAGES_PROJECT>.pages.dev"
#   DEPLOY_MAIN_URL                                required for production outside GitHub Actions: SSH address of the
#                                                  repository on GitHub, e.g. git@github.com:<owner>/<repo>.git
#   GITHUB_ACTIONS, GITHUB_SHA                     set by GitHub Actions: GITHUB_SHA must equal HEAD in production
#   GITHUB_OUTPUT, GITHUB_STEP_SUMMARY             set by GitHub Actions (optional)
# Test hooks: WRANGLER_BIN (default scripts/deploy/node_modules/.bin/wrangler), DEPLOY_DIST (default dist).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."

die() { echo "  ✖ $*" >&2; exit 1; }
warn() { echo "  ⚠ $*" >&2; }
abort() { die "$* – nichts hochgeladen"; }
short() { printf '%s' "${1:0:12}"; }
is_hash() {
  local LC_ALL=C
  case "$1" in '' | *[!0-9a-f]*) return 1 ;; esac
  [ "${#1}" -eq 40 ]
}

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

# (1b) The build must belong to the checked out commit (ADR-0013, US-023). Every check command reports its status
# explicitly: a failing command never counts as a passed check (US-023/AK-11).
command -v git >/dev/null 2>&1 \
  || abort "git ist nicht installiert – der Stand des Builds ist nicht prüfbar; aus einem Klon des Repositorys ausliefern"
rc=0
top=$(git rev-parse --show-toplevel 2>/dev/null) || rc=$?
# -ef compares the directories themselves (symlinks, case-insensitive file systems)
if [ "$rc" -ne 0 ] || [ -z "$top" ] || ! [ "$top" -ef . ]; then
  abort "Kein Git-Repository – der Stand des Builds ist nicht prüfbar; aus einem Klon des Repositorys ausliefern"
fi
rc=0
head=$(git rev-parse HEAD 2>/dev/null) || rc=$?
if [ "$rc" -ne 0 ] || ! is_hash "$head"; then
  abort "Ausgecheckter Commit nicht lesbar (git Exit $rc)"
fi

id_problem="Build-Kennung $DEPLOY_DIST/build-id.json fehlt oder ist ungültig"
rc=0
build_id=$($LIB build-id "$DEPLOY_DIST/build-id.json" 2>&1) || rc=$?
[ "$rc" -eq 0 ] || abort "$id_problem ($build_id) – zuerst 'npm run build' ausführen"
build_commit=$(printf '%s\n' "$build_id" | sed -n 's/^commit=//p')
build_version=$(printf '%s\n' "$build_id" | sed -n 's/^version=//p')
build_dirty=$(printf '%s\n' "$build_id" | sed -n 's/^dirty=//p')
case "$build_dirty" in
  true | false) ;;
  *) abort "$id_problem (nicht ausgewertet) – zuerst 'npm run build' ausführen" ;;
esac
[ -n "$build_commit" ] \
  || abort "Build wurde ohne Git gebaut (Build-Kennung ohne Commit) – im Klon 'npm run build' ausführen"
[ "$build_commit" = "$head" ] \
  || abort "Build passt nicht zum ausgecheckten Stand: Build $(short "$build_commit") (Version $build_version), ausgecheckt $(short "$head") – zuerst 'npm run build' ausführen"

# Production or preview, decided once. Only exit 0 and 1 are answers; a failing check never turns a production
# delivery into a preview (US-023/AK-11).
rc=0
$LIB is-production "$DEPLOY_BRANCH" || rc=$?
case "$rc" in
  0) production=true ;;
  1) production=false ;;
  *) abort "Ziel nicht ermittelbar (Exit $rc)" ;;
esac
# Exit 1 is also what Node reports for a thrown exception, while Wrangler would still upload `main` as production.
if [ "$DEPLOY_BRANCH" = "main" ] && [ "$production" != true ]; then
  abort "Ziel widersprüchlich (Branch main, aber nicht Produktion)"
fi

# (1c) Modified tree now or at build time: production aborts, preview only warns (US-023/AK-4).
rc=0
changes=$(git status --porcelain --untracked-files=all 2>/dev/null) || rc=$?
[ "$rc" -eq 0 ] || abort "Arbeitskopie nicht prüfbar (git status Exit $rc)"
modified=""
if [ -n "$changes" ]; then
  count=$(printf '%s\n' "$changes" | awk 'END { print NR }')
  modified="Arbeitskopie verändert: $count Datei(en) geändert oder neu"
fi
if [ "$build_dirty" = "true" ]; then
  modified="${modified:+$modified; }Build aus veränderter Arbeitskopie gebaut"
fi
commit_dirty=false
if [ -n "$modified" ]; then
  commit_dirty=true
  if [ "$production" = true ]; then
    abort "$modified – Produktions-Auslieferung abgebrochen"
  fi
  warn "$modified – Vorschau wird trotzdem ausgeliefert"
fi

# (1d) Production only from `main` of GitHub (US-023/AK-13). ls-remote asks the source on every run and writes no
# ref, so an earlier fetched state can never stand in. In GitHub Actions the job checked out from GitHub itself.
if [ "$production" != true ]; then
  target="Vorschau (Branch $DEPLOY_BRANCH)"
  comparison="Abgleich mit main: entfällt (Vorschau)"
elif [ "${GITHUB_ACTIONS:-}" = "true" ]; then
  target="PRODUKTION (Branch main)"
  comparison="Abgleich mit main: entfällt (GitHub Actions)"
  sha=${GITHUB_SHA:-}
  if [ "$sha" != "$head" ]; then
    shown_sha="nicht gesetzt"
    [ -z "$sha" ] || shown_sha=$(short "$sha")
    abort "GITHUB_SHA ($shown_sha) ist nicht der ausgecheckte Stand ($(short "$head"))"
  fi
else
  target="PRODUKTION (Branch main)"
  [ -n "${DEPLOY_MAIN_URL:-}" ] \
    || abort "DEPLOY_MAIN_URL ist nicht gesetzt – ohne Abgleich mit main von GitHub keine Produktions-Auslieferung (Einrichtung: docs/manual/auslieferung-mac.md)"
  # never print credentials that may be part of an http(s) address
  shown_url=$(printf '%s\n' "$DEPLOY_MAIN_URL" | sed 's#^\([Hh][Tt][Tt][Pp][Ss]*://\)[^/]*@#\1***@#')
  rc=0
  refs=$(GIT_TERMINAL_PROMPT=0 git ls-remote --exit-code -- "$DEPLOY_MAIN_URL" refs/heads/main) || rc=$?
  remote_main=$(printf '%s\n' "$refs" | awk '$2 == "refs/heads/main" { print $1 }')
  if [ "$rc" -ne 0 ] || ! is_hash "$remote_main"; then
    abort "main von GitHub konnte nicht geholt werden ($shown_url, git Exit $rc) – kein Netz, kein Zugang oder Branch fehlt"
  fi
  [ "$remote_main" = "$head" ] \
    || abort "Ausgecheckter Stand $(short "$head") ist nicht main von GitHub ($(short "$remote_main")) – main von GitHub holen, neu bauen, erneut ausliefern"
  comparison="Abgleich: main von GitHub ($shown_url) = ausgecheckter Stand"
fi

echo "  Stand: Commit $head, Version $build_version"
echo "  Ziel: $target"
echo "  $comparison"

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
  if [ "$production" = true ]; then
    die "$msg – Produktions-Auslieferung abgebrochen, nichts hochgeladen"
  fi
  warn "$msg – Vorschau wird trotzdem ausgeliefert"
fi

# (4) Upload exactly the downloaded artifact; Wrangler never builds.
args=(pages deploy "$DEPLOY_DIST" --project-name "$PAGES_PROJECT" --branch "$DEPLOY_BRANCH"
  "--commit-dirty=$commit_dirty" --commit-hash "$head")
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
  if [ "$production" = true ]; then echo "- Produktion: $PAGES_EXPECTED_SUBDOMAIN"; else echo "- Vorschau"; fi
  echo "- Adresse dieser Auslieferung: $url"
  [ -z "$alias_url" ] || echo "- Branch-Adresse: $alias_url"
} >>"${GITHUB_STEP_SUMMARY:-/dev/null}"
echo "  Ausgeliefert: $url"
