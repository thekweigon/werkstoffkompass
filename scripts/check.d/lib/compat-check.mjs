// Compatibility check for the shell scripts under scripts/ (US-019/AK-4): bash 3.2 and BSD tools (macOS).
// Reports every construct from the forbidden list with file, line and construct name. A line can opt out with
// "# compat-ignore: <reason>" (an empty reason is an error). Comment-only lines are not scanned; this checker is
// a .mjs file and therefore never scans its own pattern list.
//   node scripts/check.d/lib/compat-check.mjs [dir ...]      (default: scripts)
import { isMain } from './is-main.mjs';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Command word: at line start or after a separator/keyword (so words inside strings are mostly ignored).
const CMD = String.raw`(?:^|[;&|({\x60!]|\b(?:then|do|else|elif|if|while|until|exec|time|env|xargs|nice|nohup|sudo|command(?!\s+-[vV]))(?:\s+-\w\s+\d+(?=\s)|\s+-\S+|\s+\w+=\S*)*)\s*`;
const ARG = String.raw`(?:\s[^|;&\n]*?)?`; // arguments between command and flag

export const RULES = [
  // Bash >= 4
  { id: 'mapfile', re: /(?<![\w./-])mapfile(?![\w-])/ },
  { id: 'readarray', re: /(?<![\w./-])readarray(?![\w-])/ },
  { id: 'declare -A', re: /\b(?:declare|typeset)\s+-[a-zA-Z]*A/ },
  { id: 'local -A', re: /\blocal\s+-[a-zA-Z]*A/ },
  { id: 'declare -n', re: /\b(?:declare|typeset)\s+-[a-zA-Z]*n/ },
  { id: 'local -n', re: /\blocal\s+-[a-zA-Z]*n/ },
  { id: '${var,,} / ${var,}', re: /\$\{[A-Za-z_]\w*(?:\[[^\]]*\])?,/ },
  { id: '${var^^} / ${var^}', re: /\$\{[A-Za-z_]\w*(?:\[[^\]]*\])?\^/ },
  { id: '${var@…}', re: /\$\{!?[A-Za-z_]\w*(?:\[[^\]]*\])?@[A-Za-z]/ },
  { id: 'declare -g/-l/-u', re: /\b(?:declare|typeset|local)\s+-[a-zA-Z]*[glu]/ },
  { id: '${var:0:-N}', re: /\$\{\w+:(?!-)[^}:]*:\s*-\d/ },
  { id: '[[ -v var ]]', re: /\[\[\s+(?:!\s+)?-v\s/ },
  { id: '$BASHPID', re: /\bBASHPID\b/ },
  { id: 'shopt globstar/lastpipe', re: /\bshopt\s+(?:-\w+\s+)*(?:globstar|lastpipe)\b/ },
  { id: ';;&', re: /;;&/ },
  { id: ';&', re: /(?<!;);&(?!&)/ },
  { id: 'negative array index', re: /\w\[-\d+\]/ },
  { id: 'coproc', re: /(?<![\w./-])coproc(?![\w-])/ },
  { id: 'wait -n', re: /\bwait\s+(?:-\w*\s+)*-\w*n/ },
  { id: '$EPOCHSECONDS', re: /\bEPOCHSECONDS\b/ },
  { id: '$EPOCHREALTIME', re: /\bEPOCHREALTIME\b/ },
  { id: '|&', re: /\|&/ },
  { id: '&>>', re: /&>>/ },
  // GNU specific
  { id: 'xargs -r', re: /\bxargs\b(?:\s+-\S+)*?\s+(?:-[a-zA-Z0-9]*r[a-zA-Z0-9]*|--no-run-if-empty)(?=\s|$)/ },
  { id: 'sed -i ohne angehängtes Suffix', re: new RegExp(String.raw`\bsed${ARG}\s(?:-[A-Za-z]*i(?=\s|$)|--in-place)`) },
  { id: 'grep -P', re: new RegExp(String.raw`\b(?:grep|egrep)${ARG}\s(?:-[A-Za-z]*P[A-Za-z]*|--perl-regexp)(?=\s|$)`) },
  { id: 'grep -z', re: new RegExp(String.raw`\b(?:grep|egrep)${ARG}\s(?:-[A-Za-z]*z[A-Za-z]*|--null-data)(?=\s|$)`) },
  { id: 'find -printf', re: new RegExp(String.raw`\bfind${ARG}\s-printf\b`) },
  { id: 'readlink -f', re: new RegExp(String.raw`\breadlink${ARG}\s(?:-[A-Za-z]*f|--canonicalize)(?=\s|$)`) },
  { id: 'date -d', re: new RegExp(String.raw`\bdate${ARG}\s(?:-d|--date)(?=[\s=]|$)`) },
  { id: 'stat -c', re: new RegExp(String.raw`\bstat${ARG}\s(?:-c|--format|--printf)(?=[\s=]|$)`) },
  { id: 'sort -V', re: new RegExp(String.raw`\bsort${ARG}\s(?:-[A-Za-z]*V|--version-sort)`) },
  { id: 'head -n -N', re: /\bhead\b[^|;&\n]*?\s(?:-n\s*-\d|--lines[=\s]-\d)/ },
  { id: 'sha256sum', re: /(?<![\w./-])sha256sum(?![\w-])/ },
  { id: 'timeout', re: new RegExp(`${CMD}timeout(?=\\s)`) },
  { id: 'tac', re: new RegExp(`${CMD}tac(?=\\s|$)`) },
];

/** Scans shell text; returns [{ line, construct, message }]. */
export function checkText(text) {
  const findings = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const start = i;
    let logical = lines[i];
    // join continuation lines so that options on a following line are seen
    while (/\\$/.test(logical) && i + 1 < lines.length) {
      logical = logical.slice(0, -1) + ' ' + lines[++i].trim();
    }
    const trimmed = logical.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    const ignore = /#\s*compat-ignore\b(:?)(.*)$/.exec(logical);
    if (ignore && ignore[1] === ':' && ignore[2].trim() !== '') continue; // valid exception with reason
    if (ignore) {
      const why = ignore[1] === ':' ? 'ohne Grund' : 'ohne Doppelpunkt und Grund';
      findings.push({ line: start + 1, construct: 'compat-ignore', message: `compat-ignore ${why} (# compat-ignore: <Grund>)` });
      if (ignore[1] === ':') continue; // empty reason: reported, constructs on the line are not reported twice
    }
    for (const rule of RULES) {
      if (rule.re.test(logical)) {
        findings.push({ line: start + 1, construct: rule.id, message: `nicht bash-3.2-/BSD-verträglich: ${rule.id}` });
      }
    }
  }
  return findings;
}

function isShellScript(path, name) {
  if (name.endsWith('.sh')) return true;
  if (name.includes('.')) return false;
  return /^#!.*\b(?:ba)?sh\b/.test(readFileSync(path, 'utf8').split('\n', 1)[0]);
}

/** Lists shell scripts below dir (without node_modules). */
export function listScripts(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    if (name === 'node_modules' || name === '.git') continue;
    const path = join(dir, name);
    const st = lstatSync(path); // lstat: never follow symlinks (loops)
    if (st.isDirectory()) out.push(...listScripts(path));
    else if (st.isFile() && isShellScript(path, name)) out.push(path);
  }
  return out;
}

/** Checks all scripts below the given directories; returns "file:line: message" strings. */
export function checkDirs(dirs) {
  const problems = [];
  for (const dir of dirs) {
    for (const file of listScripts(dir)) {
      for (const f of checkText(readFileSync(file, 'utf8'))) problems.push(`${file}:${f.line}: ${f.message}`);
    }
  }
  return problems;
}

if (isMain(import.meta.url)) {
  const dirs = process.argv.length > 2 ? process.argv.slice(2) : ['scripts'];
  const problems = checkDirs(dirs);
  for (const p of problems) console.error(`  ✖ ${p}`);
  if (problems.length > 0) process.exit(1);
  console.log(`  ${dirs.join(', ')}: keine bash-4-/GNU-Konstrukte`);
}
