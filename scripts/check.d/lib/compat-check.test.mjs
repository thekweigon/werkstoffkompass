// Self-test of the portability check (US-019/AK-4, AK-5): text checks plus CLI runs in temporary directories.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDirs, checkText, RULES } from './compat-check.mjs';

// One forbidden line per construct of the list in the story (US-019/AK-4).
const forbidden = {
  mapfile: 'mapfile -t files < <(ls)',
  readarray: 'readarray -t files < list.txt',
  'declare -A': 'declare -A map',
  'local -A': '  local -A map',
  'declare -n': 'declare -n ref=other',
  'local -n': 'local -n ref=other',
  '${var,,} / ${var,}': 'x=${name,,}; y=${name,}',
  '${var^^} / ${var^}': 'x=${name^^}; y=${name^}',
  '${var@…}': 'x=${name@Q}',
  'declare -g/-l/-u': 'declare -l lower=X',
  '${var:0:-N}': 'x=${name:0:-1}',
  '[[ -v var ]]': 'if [[ -v name ]]; then :; fi',
  $BASHPID: 'echo $BASHPID',
  'shopt globstar/lastpipe': 'shopt -s globstar',
  ';;&': 'case $x in a) echo a ;;& b) echo b ;; esac',
  ';&': 'case $x in a) echo a ;& b) echo b ;; esac',
  'negative array index': 'last=${arr[-1]}',
  coproc: 'coproc mycoproc { cat; }',
  'wait -n': 'wait -n',
  $EPOCHSECONDS: 'now=$EPOCHSECONDS',
  $EPOCHREALTIME: 'now=${EPOCHREALTIME}',
  '|&': 'cmd |& tee log',
  '&>>': 'cmd &>> log',
  'xargs -r': 'ls | xargs -r rm',
  'sed -i ohne angehängtes Suffix': "sed -i 's/a/b/' file",
  'grep -P': "grep -P '\\d+' file",
  'grep -z': 'grep -z foo file',
  'find -printf': "find . -printf '%p\\n'",
  'readlink -f': 'p=$(readlink -f "$0")',
  'date -d': 'date -d yesterday +%F',
  'stat -c': 'stat -c %s file',
  'sort -V': 'sort -V versions',
  'head -n -N': 'head -n -1 file',
  sha256sum: 'sha256sum file',
  timeout: 'timeout 5 sleep 10',
  tac: 'tac file',
};

test('US-019/AK-5: every construct of the list has a rule and is detected on its own', () => {
  for (const rule of RULES) assert.ok(rule.id in forbidden, `no test line for rule ${rule.id}`);
  for (const [construct, line] of Object.entries(forbidden)) {
    const found = checkText(`#!/usr/bin/env bash\n${line}\n`);
    assert.ok(
      found.some((f) => f.construct === construct && f.line === 2),
      `${construct} not detected in: ${line} (found: ${found.map((f) => f.construct).join(', ')})`,
    );
  }
});

test('US-019/AK-5: only the construct under test is reported (no cross-talk between rules)', () => {
  for (const [construct, line] of Object.entries(forbidden)) {
    const ids = checkText(line).map((f) => f.construct);
    // mapfile line contains "<(" only; the pair ;;& also contains ;& by nature of the text -> excluded by lookbehind
    assert.deepEqual([...new Set(ids)], [construct], `${construct}: ${ids.join(', ')}`);
  }
});

test('US-019/AK-5: permitted spellings pass', () => {
  const ok = [
    'while IFS= read -r line; do files+=("$line"); done < list.txt',
    "sed -i.bak 's/a/b/' file",
    "sed -n 's/a/b/p' file",
    'sed -nE "s/^x=(.*)$/\\1/p" file',
    'shasum -a 256 file',
    'echo "${!prefix@}" "${arr[@]}" "${#arr[@]}" "${!var:-}" "${arr[0]}" "${var:-x}" "${var#pre}" "${var%suf}"',
    'find . -name x -print0 | xargs -0 grep -l y',
    'grep -E "a|b" file; grep -Ev x file; grep -rl --include=x.ts y src; grep -qE z file',
    'python3 -c "import readlink"; readlink "$0"',
    'date +%s; stat -f %z file; sort -n file; head -n 1 file; head -1 file',
    'echo "timeout is 5 s"; run_with_timeout 5; testTimeout=5',
    'cmd1 && cmd2 || cmd3; case $x in a) ;; esac; cmd &',
    '[ "$a" = b ] && echo ok;',
    'if command -v tac >/dev/null; then :; fi; command -V timeout; command -v timeout >/dev/null || true',
    'echo "${x:-a:-1}" "${x:0:2}"',
    '# mapfile only in a comment',
    '',
  ];
  for (const line of ok) assert.deepEqual(checkText(line), [], `false positive: ${line}`);
});

test('US-019/AK-4: sed -i with detached suffix argument, long forms and prefixed commands are detected', () => {
  const bad = [
    ["sed -i '' 's/a/b/' file", 'sed -i ohne angehängtes Suffix'],
    ['sed --in-place s/a/b/ file', 'sed -i ohne angehängtes Suffix'],
    ['sort --version-sort v', 'sort -V'],
    ['head --lines=-2 f', 'head -n -N'],
    ['stat --printf=%s f', 'stat -c'],
    ['stat --format=%s f', 'stat -c'],
    ['readlink --canonicalize p', 'readlink -f'],
    ['echo "${arr[@]@Q}" "${arr[*]@A}"', '${var@…}'],
    ['if timeout 5 cmd; then :; fi', 'timeout'],
    ['while tac f; do :; done', 'tac'],
    ['until timeout 1 x; do :; done', 'timeout'],
    ['env FOO=1 timeout 5 cmd', 'timeout'],
    ['ls | xargs -0 timeout 5 cmd', 'timeout'],
    ['nice tac f', 'tac'],
    ['ls | xargs -n 1 timeout 5', 'timeout'],
    ['nice -n 5 timeout 5 cmd', 'timeout'],
    ['command timeout 5 cmd', 'timeout'],
  ];
  for (const [line, construct] of bad) {
    assert.ok(checkText(line).some((f) => f.construct === construct), `not detected: ${line}`);
  }
  assert.deepEqual(checkText("sed -i.bak 's/a/b/' file"), []);
});

test('US-019/AK-4: option on a continuation line is seen, finding names the start line', () => {
  const found = checkText('echo a\nls |\n  xargs \\\n  -r rm\n');
  assert.deepEqual(found.map((f) => [f.line, f.construct]), [[3, 'xargs -r']]);
});

test('US-019/AK-4: compat-ignore with reason allows, empty reason fails', () => {
  assert.deepEqual(checkText('mapfile -t a < f # compat-ignore: nur im Container genutzt'), []);
  const empty = checkText('mapfile -t a < f # compat-ignore:');
  assert.deepEqual(empty.map((f) => f.construct), ['compat-ignore']);
  const blank = checkText('mapfile -t a < f # compat-ignore:    ');
  assert.deepEqual(blank.map((f) => f.construct), ['compat-ignore']);
  // without colon it is no exception: reported, and the construct is reported as well
  const noColon = checkText('tac f # compat-ignore wegen Container');
  assert.deepEqual(noColon.map((f) => f.construct).sort(), ['compat-ignore', 'tac']);
});

test('US-019/AK-4: directory scan names file and line, skips node_modules and non-shell files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'compat-'));
  try {
    mkdirSync(join(dir, 'node_modules'));
    mkdirSync(join(dir, 'sub'));
    writeFileSync(join(dir, 'node_modules', 'x.sh'), 'mapfile -t a\n');
    writeFileSync(join(dir, 'tool.mjs'), 'mapfile\n');
    writeFileSync(join(dir, 'sub', 'a.sh'), '#!/bin/bash\necho ok\nreadarray -t a\n');
    writeFileSync(join(dir, 'sub', 'hook'), '#!/usr/bin/env bash\ntac f\n');
    const problems = checkDirs([dir]);
    assert.equal(problems.length, 2);
    assert.match(problems[0], /sub\/a\.sh:3: .*readarray/);
    assert.match(problems[1], /sub\/hook:2: .*tac/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('US-019/AK-4: the real scripts under scripts/ are clean', () => {
  assert.deepEqual(checkDirs(['scripts']), []);
});

const checker = resolve(dirname(fileURLToPath(import.meta.url)), 'compat-check.mjs');

test('US-019/AK-4: CLI runs for a path with spaces, exits 1 on a bad script and 0 on a clean one', () => {
  const base = mkdtempSync(join(tmpdir(), 'compat cli-'));
  try {
    const scripts = join(base, 'my scripts');
    mkdirSync(scripts);
    writeFileSync(join(scripts, 'ok.sh'), '#!/usr/bin/env bash\necho ok\n');
    const clean = spawnSync('node', [checker, scripts], { encoding: 'utf8' });
    assert.equal(clean.status, 0, clean.stderr);
    assert.match(clean.stdout, /keine bash-4-\/GNU-Konstrukte/);
    // the checker itself lives in a path with spaces, too
    const copy = join(base, 'tool dir');
    mkdirSync(copy);
    writeFileSync(join(copy, 'compat-check.mjs'), readFileSync(checker, 'utf8'));
    writeFileSync(join(copy, 'is-main.mjs'), readFileSync(join(dirname(checker), 'is-main.mjs'), 'utf8'));
    writeFileSync(join(scripts, 'bad.sh'), '#!/usr/bin/env bash\nmapfile -t a < f\n');
    const r = spawnSync('node', [join(copy, 'compat-check.mjs'), scripts], { encoding: 'utf8' });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, /bad\.sh:2: .*mapfile/);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
