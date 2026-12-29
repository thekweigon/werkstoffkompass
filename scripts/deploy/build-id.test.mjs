// Unit tests of the build id (ADR-0013, US-023): injected git runner and temporary repositories, never the real
// working tree and never the network.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';
import {
  BUILD_ID_FILE,
  formatBuildId,
  gitRunner,
  parseBuildId,
  readGitState,
} from './build-id.mjs';

// Shield against the developer's git setup (signing, hooks, status settings) and an outer git context.
for (const name of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE']) delete process.env[name];
Object.assign(process.env, {
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: devNull,
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.invalid',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.invalid',
});

const SHA = '1111111111111111111111111111111111111111';
const VALID = { commit: SHA, version: '0.3.0', dirty: false };
const temps = [];
after(() => temps.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function tempDir() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'wk-build-id-')));
  temps.push(dir);
  return dir;
}

function makeRepo() {
  const root = tempDir();
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  git('init', '-q');
  writeFileSync(join(root, '.gitignore'), 'dist/\n');
  writeFileSync(join(root, 'app.txt'), 'one\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'first');
  return { root, git, head: git('rev-parse', 'HEAD') };
}

const state = (root) => readGitState(gitRunner(root), root);

/** Stand-in for git: answers per sub-command; an Error value is thrown. */
const fakeRun = (answers) => (args) => {
  const key = args[0] === 'status' ? 'status' : args[1];
  const answer = answers[key];
  if (answer instanceof Error) throw answer;
  return answer;
};

describe('readGitState', () => {
  test('US-023/AK-5: a clean checkout yields HEAD and dirty false, ignored dist/ included', () => {
    const { root, head } = makeRepo();
    mkdirSync(join(root, 'dist'));
    writeFileSync(join(root, 'dist', 'index.html'), '<html>');
    assert.deepEqual(state(root), { commit: head, dirty: false });
  });

  test('US-023/AK-4: a changed, staged or new file makes the state dirty', () => {
    for (const change of ['modified', 'staged', 'new']) {
      const { root, git, head } = makeRepo();
      writeFileSync(join(root, change === 'new' ? 'other.txt' : 'app.txt'), 'two\n');
      if (change === 'staged') git('add', '-A');
      assert.deepEqual(state(root), { commit: head, dirty: true }, change);
    }
  });

  test('US-023/AK-4: files in a new folder make the state dirty, asked file by file', () => {
    const { root, head } = makeRepo();
    mkdirSync(join(root, 'folder'));
    writeFileSync(join(root, 'folder', 'a.txt'), 'x');
    const asked = [];
    const real = gitRunner(root);
    const result = readGitState((args) => (asked.push(args.join(' ')), real(args)), root);
    assert.deepEqual(result, { commit: head, dirty: true });
    assert.ok(asked.includes('status --porcelain --untracked-files=all'));
  });

  test('US-023/AK-4: a new file counts even with status.showUntrackedFiles=no', () => {
    const { root, git } = makeRepo();
    git('config', 'status.showUntrackedFiles', 'no');
    writeFileSync(join(root, 'other.txt'), 'x');
    assert.equal(state(root).dirty, true);
  });

  test('US-023/AK-8: outside a repository yields commit null and dirty', () => {
    const root = tempDir();
    assert.deepEqual(state(root), { commit: null, dirty: true });
  });

  test('US-023/AK-8: inside a foreign parent repository yields commit null', () => {
    const { root } = makeRepo();
    const nested = join(root, 'dist', 'unpacked');
    mkdirSync(nested, { recursive: true });
    assert.deepEqual(state(nested), { commit: null, dirty: true });
  });

  test('US-023/AK-8: without git on PATH (ENOENT) yields commit null without throwing', () => {
    const { root } = makeRepo();
    const path = process.env.PATH;
    process.env.PATH = tempDir();
    try {
      assert.throws(() => gitRunner(root)(['--version']), { code: 'ENOENT' });
      assert.deepEqual(state(root), { commit: null, dirty: true });
    } finally {
      process.env.PATH = path;
    }
  });

  test('US-023/AK-8: a repository without any commit yields commit null', () => {
    const root = tempDir();
    execFileSync('git', ['init', '-q'], { cwd: root });
    assert.equal(state(root).commit, null);
  });

  test('US-023/AK-8: a failing or nonsensical git command never yields a clean state or a commit', () => {
    const root = tempDir();
    const ok = { '--show-toplevel': `${root}\n`, HEAD: `${SHA}\n`, status: '' };
    assert.deepEqual(readGitState(fakeRun(ok), root), { commit: SHA, dirty: false });
    const broken = new Error('exit 128');
    const run = (override) => readGitState(fakeRun({ ...ok, ...override }), root);
    assert.deepEqual(run({ '--show-toplevel': broken }), { commit: null, dirty: true });
    assert.deepEqual(run({ '--show-toplevel': '' }), { commit: null, dirty: true });
    assert.deepEqual(run({ HEAD: broken }), { commit: null, dirty: false });
    assert.deepEqual(run({ HEAD: 'HEAD\n' }), { commit: null, dirty: false });
    assert.deepEqual(run({ status: broken }), { commit: SHA, dirty: true });
  });
});

describe('formatBuildId and parseBuildId', () => {
  test('US-023/AK-10: formatBuildId writes exactly commit, version, dirty as one line', () => {
    const extra = { dirty: false, version: '0.3.0', commit: SHA };
    assert.equal(formatBuildId(extra), `{"commit":"${SHA}","version":"0.3.0","dirty":false}\n`);
    assert.equal(BUILD_ID_FILE, 'build-id.json');
    assert.throws(() => formatBuildId({ ...VALID, host: 'mac' }), /zusätzliches Feld/);
  });

  test('US-023/AK-9: the same commit gives a byte-identical build id without timestamp', () => {
    const { root } = makeRepo();
    const make = () => formatBuildId({ ...state(root), version: '0.3.0' });
    const first = make();
    assert.equal(make(), first);
    assert.deepEqual(Object.keys(JSON.parse(first)), ['commit', 'version', 'dirty']);
  });

  test('US-023/AK-8: a build id without commit is valid', () => {
    const id = { commit: null, version: '0.3.0', dirty: true };
    assert.deepEqual(parseBuildId(formatBuildId(id)), id);
  });

  test('US-023/AK-2: parseBuildId accepts what formatBuildId writes, also pre-release versions', () => {
    for (const id of [VALID, { ...VALID, version: '1.0.0-rc.1', dirty: true }]) {
      assert.deepEqual(parseBuildId(formatBuildId(id)), id);
    }
  });

  test('US-023/AK-2: parseBuildId rejects empty, truncated, oversized and non-object content', () => {
    const text = formatBuildId(VALID);
    for (const bad of ['', text.slice(0, 20), '<!doctype html>', 'null', '[]', '"x"', '7']) {
      assert.throws(() => parseBuildId(bad), /JSON/, JSON.stringify(bad));
    }
    assert.throws(() => parseBuildId(text + ' '.repeat(256)), /größer als 256 Byte/);
  });

  test('US-023/AK-2: parseBuildId rejects missing fields and wrong types or values', () => {
    for (const key of Object.keys(VALID)) {
      const { [key]: _removed, ...rest } = VALID;
      assert.throws(() => parseBuildId(JSON.stringify(rest)), new RegExp(`Feld fehlt: ${key}`));
    }
    const bad = {
      commit: ['', SHA.slice(0, 12), SHA.toUpperCase().replace(/1/g, 'A'), `${SHA}\n`, 1, false],
      version: ['', 'v0.3.0', '0.3', '0.3.0 ', 3, null],
      dirty: ['false', 0, null],
    };
    for (const [key, values] of Object.entries(bad)) {
      for (const value of values) {
        const text = JSON.stringify({ ...VALID, [key]: value });
        assert.throws(() => parseBuildId(text), new RegExp(`^Error: ${key} `), text);
      }
    }
  });

  test('US-023/AK-10: parseBuildId rejects any additional field (path, branch, host)', () => {
    for (const key of ['path', 'branch', 'host', 'builtAt']) {
      const text = JSON.stringify({ ...VALID, [key]: 'x' });
      assert.throws(() => parseBuildId(text), /zusätzliches Feld/, key);
    }
  });
});
