// Self-test of the check chain itself (US-019/AK-1, AK-2, AK-3): stage 15 on temporary project copies and
// check.sh on a temporary stage directory (CHECK_DIR). Works only in temporary directories.
import assert from 'node:assert/strict';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { after, test } from 'node:test';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const common = join(repo, 'scripts/check.d/lib/common.sh');
const tmp = mkdtempSync(join(tmpdir(), 'check-chain-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let counter = 0;
const fresh = (name) => {
  const dir = join(tmp, `${name}-${++counter}`);
  mkdirSync(dir, { recursive: true });
  return dir;
};
const run = (cmd, args, { env = {}, cwd } = {}) => {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', env: { ...process.env, ...env } });
  return { status: r.status, out: r.stdout, err: r.stderr, all: r.stdout + r.stderr };
};
/** Writes an executable stand-in tool into a fresh bin directory and returns the directory. */
const fakeBin = (tools) => {
  const bin = fresh('bin');
  for (const [name, body] of Object.entries(tools)) {
    writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`);
    chmodSync(join(bin, name), 0o755);
  }
  return bin;
};

/** Temporary project copy with the real stage 15 and common.sh and the given src files. */
function projectCopy(srcFiles) {
  const root = fresh('project');
  mkdirSync(join(root, 'scripts/check.d/lib'), { recursive: true });
  cpSync(join(repo, 'scripts/check.d/15-guards.sh'), join(root, 'scripts/check.d/15-guards.sh'));
  cpSync(common, join(root, 'scripts/check.d/lib/common.sh'));
  for (const [path, text] of Object.entries(srcFiles)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}
const stage15 = (root, env) => run('bash', [join(root, 'scripts/check.d/15-guards.sh')], { env });

const clean = { 'src/domain/a.ts': 'export const a = 1;\n', 'src/features/b.tsx': 'export const b = 2;\n' };

test('US-019/AK-1: clean copy is green (control)', () => {
  const r = stage15(projectCopy(clean));
  assert.equal(r.status, 0, r.all);
  assert.match(r.out, /ohne Befund/);
});

test('US-019/AK-1: deliberate violation makes stage 15 red and names the rule (positive control)', () => {
  const root = projectCopy({ ...clean, 'src/features/bad.tsx': 'export const x = () => eval("1");\n' });
  const r = stage15(root);
  assert.notEqual(r.status, 0, r.all);
  assert.match(r.err, /G6 Unsicheres HTML\/Code/);
  assert.match(r.err, /src\/features\/bad\.tsx:1/);
  assert.doesNotMatch(r.out, /ohne Befund/);
});

test('US-019/AK-1: violation of a rule on a second file list (G4 include list) is found as well', () => {
  const root = projectCopy({ ...clean, 'src/domain/bad.ts': "import React from 'react';\n" });
  const r = stage15(root);
  assert.notEqual(r.status, 0, r.all);
  assert.match(r.err, /G4 Fachlogik framework-frei/);
});

test('US-019/AK-2: empty file list although src/ has sources is red with a hint, not green', () => {
  const root = projectCopy(clean);
  const bin = fakeBin({ find: 'exit 0' }); // find lists nothing, like a mapfile that stays empty
  const r = stage15(root, { PATH: `${bin}:${process.env.PATH}` });
  assert.notEqual(r.status, 0, r.all);
  assert.match(r.err, /Dateiliste leer/);
  assert.doesNotMatch(r.out, /ohne Befund/);
});

test('US-019/AK-2: empty src/ (no sources at all) stays green', () => {
  const root = projectCopy({});
  mkdirSync(join(root, 'src'));
  const r = stage15(root);
  assert.equal(r.status, 0, r.all);
});

// ---- AK-3: check.sh on a temporary stage directory ----
const stageText = (body) => `#!/usr/bin/env bash\nsource "${common}"\n${body}\n`;
function checkSh(stages, { env = {}, args = [] } = {}) {
  const dir = fresh('stages');
  for (const [name, body] of Object.entries(stages)) writeFileSync(join(dir, name), body.startsWith('#!') ? body : stageText(body));
  return run('bash', [join(repo, 'scripts/check.sh'), ...args], { env: { CHECK_DIR: dir, ...env }, cwd: repo });
}
const bad = fakeBin({ badtool: 'echo broken >&2; exit 2' });

const aborting = {
  'unknown command': 'no_such_command_xyz\necho "ohne Befund"',
  'syntax error': 'echo start\nif then fi\necho "ohne Befund"',
  'unreadable file': 'cat /nonexistent-dir/file.txt\necho "ohne Befund"',
  'tool with error status': 'badtool\necho "ohne Befund"',
  'grep with error status': 'grep foo /nonexistent-dir/file.txt\necho "ohne Befund"',
  'failing step inside a pipeline': 'badtool | cat\necho "ohne Befund"',
  'failing command substitution': 'x=$(badtool)\necho "ohne Befund"',
};
for (const [label, body] of Object.entries(aborting)) {
  test(`US-019/AK-3: stage aborting with ${label} is red, exit != 0, never "ohne Befund"`, () => {
    const r = checkSh({ '10-abort.sh': body }, { env: { PATH: `${bad}:${process.env.PATH}` } });
    assert.notEqual(r.status, 0, r.all);
    assert.match(r.out, /❌/);
    assert.doesNotMatch(r.all, /ohne Befund|✅/);
    assert.match(r.err, /NICHT bestanden: 10-abort\.sh/);
  });
}

test('US-019/AK-3: abort names the failed command and line', () => {
  const r = checkSh({ '10-abort.sh': 'no_such_command_xyz' });
  assert.match(r.err, /Abbruch: 'no_such_command_xyz' endete mit Status 127/);
});

test('US-019/AK-3: stage without common.sh (no abort protection) is red', () => {
  const r = checkSh({ '10-plain.sh': '#!/usr/bin/env bash\necho fine\n' });
  assert.notEqual(r.status, 0, r.all);
  assert.match(r.out, /❌/);
});

test('US-019/AK-3: expected non-zero statuses and skip stay allowed', () => {
  const r = checkSh({
    '10-expected.sh': 'grep nomatch /dev/null || true\nif grep -q nomatch /dev/null; then exit 1; fi\ngrep_ok -c nomatch /dev/null >/dev/null\n[ -f /nonexistent ] && echo no\necho "ohne Befund"',
    '20-skip.sh': 'skip "nicht nötig"\necho "darf nicht erreicht werden"',
  });
  assert.equal(r.status, 0, r.all);
  assert.match(r.out, /ohne Befund/);
  assert.match(r.out, /übersprungen: nicht nötig/);
  assert.doesNotMatch(r.out, /darf nicht erreicht werden|❌/);
});

test('US-019/AK-3: grep_ok fails on status >= 2 but not on 1', () => {
  const r = checkSh({ '10-g.sh': 'grep_ok -q x /nonexistent-dir/f\necho "ohne Befund"' });
  assert.notEqual(r.status, 0, r.all);
  assert.match(r.err, /grep endete mit Status 2/);
});

test('US-019/AK-3: real stages 10 and 15 turn red with a failing stand-in tool in PATH', () => {
  const bin = fakeBin({ grep: 'exit 2', npx: 'exit 2' });
  const r = run('bash', [join(repo, 'scripts/check.sh'), '10', '15'], { env: { PATH: `${bin}:${process.env.PATH}` }, cwd: repo });
  assert.notEqual(r.status, 0, r.all);
  assert.match(r.err, /NICHT bestanden: 10-lint\.sh 15-guards\.sh/);
  assert.match(r.err, /ESLint meldet Verstöße/);
  assert.match(r.err, /grep endete mit Status 2/);
  assert.doesNotMatch(r.all, /ohne Befund|✅/);
});

// ---- failures that hit only specific calls (the include lists of G4/G12 and the CSS list of G10) ----
const realTool = (name) => run('bash', ['-c', `command -v ${name}`]).out.trim();

test('US-019/AK-3: grep failing only for the G4 file filter makes stage 15 red, not green', () => {
  const bin = fakeBin({ grep: `case "$*" in *'^src/(domain|catalog)/'*) exit 2 ;; esac\nexec ${realTool('grep')} "$@"` });
  const r = stage15(projectCopy(clean), { PATH: `${bin}:${process.env.PATH}` });
  assert.notEqual(r.status, 0, r.all);
  assert.doesNotMatch(r.out, /ohne Befund/);
});

test('US-019/AK-3: grep failing only for the G12 file filter makes stage 15 red, not green', () => {
  const bin = fakeBin({ grep: `case "$*" in *'^src/sw/'*) exit 2 ;; esac\nexec ${realTool('grep')} "$@"` });
  const r = stage15(projectCopy(clean), { PATH: `${bin}:${process.env.PATH}` });
  assert.notEqual(r.status, 0, r.all);
  assert.doesNotMatch(r.out, /ohne Befund/);
});

test('US-019/AK-3: find failing only for the CSS list makes stage 15 red, not green', () => {
  const bin = fakeBin({ find: `case "$*" in *'*.css'*) exit 1 ;; esac\nexec ${realTool('find')} "$@"` });
  const root = projectCopy({ ...clean, 'src/styles/x.css': '.a { margin: 0; }\n' });
  const r = stage15(root, { PATH: `${bin}:${process.env.PATH}` });
  assert.notEqual(r.status, 0, r.all);
  assert.doesNotMatch(r.out, /ohne Befund/);
});

test('US-019/AK-2: G4 on a clean tree with sources is green; the include list is checked for an empty listing', () => {
  const r = stage15(projectCopy({ ...clean, 'src/catalog/c.ts': 'export const c = 1;\n' }));
  assert.equal(r.status, 0, r.all);
});

// ---- traceability (trace.sh, stage 70) ----
test('US-019/AK-3: trace.sh with failing grep is red and prints no end marker; stage 70 is red', () => {
  const bin = fakeBin({ grep: 'exit 2' });
  const env = { PATH: `${bin}:${process.env.PATH}` };
  const t = run('bash', [join(repo, 'scripts/trace.sh')], { env, cwd: repo });
  assert.notEqual(t.status, 0, t.all);
  assert.doesNotMatch(t.out, /trace-ende/);
  const s = run('bash', [join(repo, 'scripts/check.sh'), '70'], { env, cwd: repo });
  assert.notEqual(s.status, 0, s.all);
  assert.doesNotMatch(s.all, /trace-ende|✅/);
});

test('US-019/AK-3: trace.sh with a regular run prints the end marker; stage 70 requires it', () => {
  const t = run('bash', [join(repo, 'scripts/trace.sh')], { cwd: repo });
  assert.match(t.out, /trace-ende: \d+ Stories/);
  // a stand-in trace.sh without marker (copy of the project layout) must make stage 70 red
  const root = fresh('trace70');
  mkdirSync(join(root, 'scripts/check.d/lib'), { recursive: true });
  cpSync(join(repo, 'scripts/check.d/70-trace.sh'), join(root, 'scripts/check.d/70-trace.sh'));
  cpSync(common, join(root, 'scripts/check.d/lib/common.sh'));
  writeFileSync(join(root, 'scripts/trace.sh'), '#!/usr/bin/env bash\necho "STORY STATUS"\nexit 0\n');
  const r = run('bash', [join(root, 'scripts/check.d/70-trace.sh')]);
  assert.notEqual(r.status, 0, r.all);
  assert.match(r.err, /Endemarker/);
});

test('US-019/AK-3: trace.sh ignores tracked-but-deleted test files and counts test files with spaces', () => {
  const root = fresh('tracegit');
  const sh = (cmd) => run('bash', ['-c', cmd], { cwd: root });
  mkdirSync(join(root, 'scripts'));
  mkdirSync(join(root, 'docs/stories'), { recursive: true });
  mkdirSync(join(root, 'tests'));
  cpSync(join(repo, 'scripts/trace.sh'), join(root, 'scripts/trace.sh'));
  writeFileSync(join(root, 'docs/stories/US-900-x.md'), '---\nstatus: fertig\n---\n- **AK-1:** a\n- **AK-2:** b\n');
  writeFileSync(join(root, 'tests/with space.test.ts'), '// US-900/AK-1\n');
  writeFileSync(join(root, 'tests/gone.test.ts'), '// US-900/AK-2\n');
  sh('git init -q . && git add -A && git -c user.name=t -c user.email=t@t commit -q -m x');
  rmSync(join(root, 'tests/gone.test.ts')); // deleted, not yet git rm'd
  const r = run('bash', [join(root, 'scripts/trace.sh')], { cwd: root });
  // AK-1 is found in the file with a space, AK-2 only existed in the deleted file: reported as untested (story is "fertig")
  assert.equal(r.status, 1, r.all);
  assert.match(r.out, /US-900\s+fertig\s+2\s+AK-2$/m);
  assert.doesNotMatch(r.all, /grep endete/);
  writeFileSync(join(root, 'tests/with space.test.ts'), '// US-900/AK-1 US-900/AK-2\n');
  const ok = run('bash', [join(root, 'scripts/trace.sh')], { cwd: root });
  assert.equal(ok.status, 0, ok.all);
  assert.match(ok.out, /US-900\s+fertig\s+2\s+-$/m);
  assert.match(ok.out, /trace-ende: 1 Stories/);
});

// ---- CLIs started through a symbolic link with spaces in its name (macOS: /var -> /private/var) ----
test('US-019/AK-4: compat-check started via symlink path with spaces still checks and exits 1 on a bad script', () => {
  const base = fresh('linked');
  const link = join(base, 'link with space');
  symlinkSync(join(repo, 'scripts/check.d/lib'), link);
  const scripts = join(base, 'scripts to check');
  mkdirSync(scripts);
  writeFileSync(join(scripts, 'bad.sh'), '#!/usr/bin/env bash\nreadarray -t a < f\n');
  const bad = run('node', [join(link, 'compat-check.mjs'), scripts]);
  assert.equal(bad.status, 1, bad.all);
  assert.match(bad.err, /bad\.sh:2: .*readarray/);
  rmSync(join(scripts, 'bad.sh'));
  writeFileSync(join(scripts, 'ok.sh'), '#!/usr/bin/env bash\necho ok\n');
  const ok = run('node', [join(link, 'compat-check.mjs'), scripts]);
  assert.equal(ok.status, 0, ok.all);
  assert.match(ok.out, /keine bash-4-\/GNU-Konstrukte/);
});

test('US-019/AK-3: workflow-check started via symlink path with spaces exits 1 on an unpinned action, 0 with marker on a clean tree', () => {
  const base = fresh('linked-wf');
  const link = join(base, 'link with space');
  symlinkSync(join(repo, 'scripts/check.d/lib'), link);
  const proj = join(base, 'proj');
  mkdirSync(join(proj, '.github/workflows'), { recursive: true });
  const wf = join(proj, '.github/workflows/ci.yml');
  writeFileSync(wf, 'name: ci\non: push\njobs:\n  quality-gate:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n');
  const bad = run('node', [join(link, 'workflow-check.mjs')], { cwd: proj });
  assert.equal(bad.status, 1, bad.all);
  rmSync(wf);
  const ok = run('node', [join(link, 'workflow-check.mjs')], { cwd: proj });
  assert.equal(ok.status, 0, ok.all);
  assert.match(ok.out, /Workflows ohne Befund/);
});

test('US-019/AK-3: a check CLI that prints no success line makes the stage red (run_expect)', () => {
  const r = checkSh({ '10-silent.sh': 'run_expect "Marker" "Prüfung rot" true\necho "ohne Befund"' });
  assert.notEqual(r.status, 0, r.all);
  assert.match(r.err, /Erfolgsmeldung nicht ausgegeben/);
  assert.doesNotMatch(r.all, /ohne Befund/);
});
