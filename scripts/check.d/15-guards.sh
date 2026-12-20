#!/usr/bin/env bash
# Stage 15: cheap architecture guards (grep). Each rule: forbidden pattern outside its owning module.
# Test files (*.test.ts[x], src/test/) are exempt. A single line can opt out with "// guard-ignore: <reason>".
source "$(dirname "$0")/lib/common.sh"
[ -d src ] || skip "noch kein src/"
violations=0

# Compatible with bash 3.2 and BSD tools (US-019): no mapfile, no xargs -r. Real tool errors abort the stage
# (grep_ok from lib/common.sh: status 1 = no match is fine, >= 2 fails), empty file lists are an error.

# prod_files <exclude-regex>: production source files outside the allowed module
prod_files() {
  find src -type f \( -name '*.ts' -o -name '*.tsx' \) \
    ! -name '*.test.ts' ! -name '*.test.tsx' ! -path 'src/test/*' ! -name '*.d.ts' \
    | { if [ -n "$1" ]; then grep_ok -Ev "$1"; else cat; fi; } | sort
}

# any_source: does src/ contain any .ts/.tsx file? Deliberately not via find/prod_files, so a broken file listing is noticed.
any_source() { [ -n "$(grep_ok -rl --include='*.ts' --include='*.tsx' '' src | head -n 1)" ]; }

# load_files <newline-separated list>: fills the global array files (bash 3.2 replacement for mapfile)
load_files() {
  files=()
  local line
  while IFS= read -r line; do
    [ -z "$line" ] || files+=("$line")
  done <<EOF_LIST
$1
EOF_LIST
}

# report <title> <hits>: prints a violation block and counts it
report() {
  echo "  ✖ $1" >&2
  echo "$2" | sed 's/^/      /' >&2
  violations=$((violations + 1))
}

# scan <pattern> <newline-separated file list>: "file:line:text" hits without guard-ignore lines; empty list = no hits
scan() {
  load_files "$2"
  if [ ${#files[@]} -eq 0 ]; then
    [ -z "$2" ] || fail "Dateiliste konnte nicht eingelesen werden (nicht leer, aber Array leer) – Regel nicht geprüft"
    return 0
  fi
  grep_ok -HnE "$1" "${files[@]}" | grep_ok -v 'guard-ignore:'
}

# empty_list_error <name>: called when a rule's file list is empty; fails if src/ has sources the list should contain
empty_list_error() {
  if any_source; then
    fail "$1: Dateiliste leer, obwohl src/ Quelldateien enthält – Regel nicht geprüft (Werkzeug- oder Shell-Problem?)"
  fi
}

# rule <name> <pattern> <allowed-path-regex or ''> <hint>: all production files outside the allowed module
rule() {
  local name=$1 pattern=$2 allowed=$3 hint=$4 hits list all rest
  list=$(prod_files "$allowed")
  if [ -z "$list" ]; then
    # Empty list: only valid if there is no source at all or the allowed module covers every production file (US-019/AK-2).
    all=$(prod_files '')
    if [ -n "$all" ] && [ -n "$allowed" ]; then
      rest=$(echo "$all" | grep_ok -Evc "$allowed")
      if [ "$rest" = "0" ]; then return 0; fi
    fi
    empty_list_error "$name"
    return 0
  fi
  hits=$(scan "$pattern" "$list")
  if [ -n "$hits" ]; then report "$name – $hint" "$hits"; fi
}

# rule_include <name> <pattern> <included-path-regex> <hint>: only the production files inside the given modules
rule_include() {
  local name=$1 pattern=$2 include=$3 hint=$4 hits list all
  all=$(prod_files '')
  if [ -z "$all" ]; then empty_list_error "$name"; return 0; fi # no production source at all, or a broken listing
  list=$(echo "$all" | grep_ok -E "$include")
  [ -n "$list" ] || return 0 # module does not exist (yet): nothing to check
  hits=$(scan "$pattern" "$list")
  if [ -n "$hits" ]; then report "$name – $hint" "$hits"; fi
}

rule "G1 Plattform-APIs" 'localStorage|sessionStorage|indexedDB|navigator\.languages?\b' \
  '^src/platform/' "Browser-/Geräte-APIs nur in src/platform/ (ADR-0005)"
rule "G2 Netzwerk" '\bfetch\(|XMLHttpRequest|WebSocket' \
  '^src/catalog/' "Netzwerkzugriff nur in der Datenzugriffsschicht src/catalog/ (ADR-0002)"
rule "G3 Formatierung" 'Intl\.|toLocale(String|DateString|TimeString)|\.toFixed\(' \
  '^src/i18n/' "Zahlen/Datum nur im Formatmodul src/i18n/format.ts formatieren (ADR-0003)"
# G4 checks only src/domain/ and src/catalog/ (include instead of exclude)
rule_include "G4 Fachlogik framework-frei" "from ['\"](react|react-dom)|from ['\"][^'\"]*/(features|app|i18n|platform)/" \
  '^src/(domain|catalog)/' "src/domain/ und src/catalog/ importieren kein React und keine UI-/Plattform-Module (ADR-0001)"
rule "G5 Katalogdatei" 'data/catalog\.json|catalog\.json' \
  '^src/catalog/' "Katalog nur über CatalogRepository laden, nie direkt importieren (ADR-0002)"
rule "G6 Unsicheres HTML/Code" 'dangerouslySetInnerHTML|\beval\(|new Function\(|\.innerHTML\s*=' \
  '' "verboten (Sicherheit, Qualitätsziel 3)"
rule "G7 Routing" 'history\.(pushState|replaceState)|location\.hash\s*=|window\.location\.href\s*=' \
  '^src/app/router/' "Navigation nur über src/app/router/ (ADR-0004)"
rule "G8 Texte im Code (Attribute)" '(aria-label|aria-description|placeholder|title|alt)="[^"{]*[A-Za-zÄÖÜäöüß]{2,}' \
  '' "Oberflächentexte aus den Textkatalogen (t('…')), nicht im Code (ADR-0003)"
rule "G9 Texte im Code (JSX-Text)" '>[[:space:]]*[A-Za-zÄÖÜäöüß][^<>{}=;()]*</[A-Za-z]' \
  '' "Oberflächentexte aus den Textkatalogen (t('…')), nicht im Code (ADR-0003)"
rule "G10 Farben/Schriften nur als Design-Variablen" '#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(|\b(bg|text|border|ring|fill|stroke|from|to|via|outline|divide|accent|caret|decoration|shadow)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white)\b|font-\[|fontFamily' \
  '' "Farben und Schriften nur über semantische Tokens aus src/styles/theme.css (ADR-0007)"

rule "G11 Service Worker/Cache-API" 'navigator\.serviceWorker|\bcaches\.|\bself\.(skipWaiting|clients|registration)\b' \
  '^src/(platform|sw)/' "Service-Worker- und Cache-APIs nur in src/platform/ und src/sw/ (ADR-0009)"
# G12: the service worker bundle must stay self-contained (dist/sw.js without imports, ADR-0009)
rule_include "G12 Service Worker eigenständig" "from ['\"]\.\./|import\(['\"]\.\./" \
  '^src/sw/' "src/sw/ importiert nur aus src/sw/ (ADR-0009)"
rule "G13 navigator.onLine" 'navigator\.onLine' \
  '' "nicht verlässlich auf iOS; „offline“ ergibt sich aus der letzten Katalogprüfung (ADR-0009, US-007)"
rule "G14 Katalogtexte" "['\"\`]catalog:" \
  '^src/i18n/' "Katalogtexte über catalogText/useCatalogText, kein Literal 'catalog:…' außerhalb src/i18n/ (ADR-0003, US-016)"
# G15: offline specs use the controllable test server, not Playwright's network emulation (ADR-0006/0009)
g15list=""
if [ -d e2e ]; then g15list=$(find e2e -maxdepth 1 -name 'offline-*.spec.ts' -print | sort); fi
g15=$(scan 'setOffline\(|\.route\(|routeFromHAR\(' "$g15list")
if [ -n "$g15" ]; then
  report "G15 Offline-Specs – kein setOffline(, .route( und routeFromHAR( in e2e/offline-*.spec.ts, Netz über den Testserver steuern (ADR-0006)" "$g15"
fi

# G10 also applies to CSS outside the theme file
css_files=$(find src -name '*.css' ! -path 'src/styles/theme.css' -print | sort)
g10css=$(scan '#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(|font-family' "$css_files")
if [ -n "$g10css" ]; then
  report "G10 Farben/Schriften in CSS außerhalb src/styles/theme.css (ADR-0007)" "$g10css"
fi

[ "$violations" -eq 0 ] || fail "$violations Guard-Regel(n) verletzt"
echo "  Guards G1–G15 ohne Befund"
