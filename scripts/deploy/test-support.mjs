// Shared fixtures for the tests of deploy.sh (US-018, US-023): temporary Git repositories holding a copy of the
// delivery scripts, local bare remotes, a Wrangler stand-in and a Git environment shielded from the developer's
// configuration. Nothing touches the real working copy or the network.
import { execFile, execFileSync } from 'node:child_process';
import {
  chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { formatBuildId } from './build-id.mjs';

const run = promisify(execFile);
const here = fileURLToPath(new URL('.', import.meta.url));
// deploy.sh and everything it loads, relative to the project root
const SCRIPTS = [
  'scripts/deploy/deploy.sh',
  'scripts/deploy/deploy-lib.mjs',
  'scripts/deploy/build-id.mjs',
  'scripts/check.d/lib/is-main.mjs',
];

// Recorded-style samples (Wrangler 4.x output shape; the first real run confirms them, see ADR-0010).
export const DEPLOY_OUTPUT = [
  '▲ [WARNING] Warning: Your working directory is a git repo and has uncommitted changes',
  '✨ Success! Uploaded 12 files (3 already uploaded) (1.23 sec)',
  '',
  '✨ Uploading _headers',
  '🌎 Deploying...',
  '✨ Deployment complete! Take a peek over at https://1a2b3c4d.example-project.pages.dev',
  '✨ Deployment alias URL: https://feature-x.example-project.pages.dev',
].join('\n');
export const LIST_OUTPUT = [
  '┌──────────────────┬────────────────────────────┬──────────────┬───────────────┐',
  '│ Project Name     │ Project Domains            │ Git Provider │ Last Modified │',
  '├──────────────────┼────────────────────────────┼──────────────┼───────────────┤',
  '│ other-project    │ other-project.pages.dev    │ No           │ 2 days ago    │',
  '├──────────────────┼────────────────────────────┼──────────────┼───────────────┤',
  '│ example-project  │ example-project.pages.dev │ Yes          │ 1 day ago     │',
  '└──────────────────┴────────────────────────────┴──────────────┴───────────────┘',
].join('\n');

const sandboxes = [];
process.on('exit', () => {
  for (const dir of sandboxes) rmSync(dir, { recursive: true, force: true });
});

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'us023-deploy-'));
  sandboxes.push(dir);
  return dir;
}

/** Environment for Git without system or user configuration (no signing, no url.insteadOf, fixed identity). */
function gitEnv(dir) {
  return {
    PATH: process.env.PATH,
    HOME: join(dir, 'home'),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: join(dir, 'home', '.gitconfig'),
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.invalid',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.invalid',
  };
}

function git(cwd, env, args) {
  return execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

let template;
/** One committed repository per test process; copied for every test (fast). */
function templateRepo() {
  if (template) return template;
  const dir = sandbox();
  mkdirSync(join(dir, 'home'));
  const env = gitEnv(dir);
  writeFileSync(env.GIT_CONFIG_GLOBAL, '[commit]\n\tgpgsign = false\n');
  const repo = join(dir, 'repo');
  for (const script of SCRIPTS) {
    mkdirSync(join(repo, dirname(script)), { recursive: true });
    copyFileSync(join(here, '../..', script), join(repo, script));
  }
  writeFileSync(join(repo, '.gitignore'), 'dist/\nnode_modules/\n');
  writeFileSync(join(repo, 'app.txt'), 'app\n');
  git(repo, env, ['init', '--quiet']);
  git(repo, env, ['symbolic-ref', 'HEAD', 'refs/heads/main']);
  git(repo, env, ['add', '-A']);
  git(repo, env, ['commit', '--quiet', '-m', 'base']);
  template = dir;
  return template;
}

/**
 * A repository with the delivery scripts plus a Wrangler stand-in outside of it. The stand-in logs every call.
 * @returns paths, the shielded environment and Git helpers
 */
export function makeRepo({ list = LIST_OUTPUT, deployOutput = DEPLOY_OUTPUT } = {}) {
  const source = templateRepo();
  const dir = sandbox();
  cpSync(source, dir, { recursive: true });
  const repo = join(dir, 'repo');
  const env = gitEnv(dir);
  const log = join(dir, 'calls.log');
  const bin = join(dir, 'wrangler');
  writeFileSync(join(dir, 'list.txt'), list);
  writeFileSync(join(dir, 'deploy.txt'), deployOutput);
  writeFileSync(
    bin,
    `#!/usr/bin/env bash
echo "$*" >>"${log}"
case "$1 $2 $3" in
  "pages project list") cat "${join(dir, 'list.txt')}" ;;
  "pages project create") echo "created" ;;
  "pages deploy "*) cat "${join(dir, 'deploy.txt')}" ;;
  *) echo "unexpected call: $*" >&2; exit 9 ;;
esac
`,
  );
  chmodSync(bin, 0o755);
  const box = {
    dir,
    repo,
    env,
    log,
    bin,
    dist: join(repo, 'dist'),
    output: join(dir, 'out.txt'),
    summary: join(dir, 'summary.md'),
    git: (...args) => git(repo, env, args),
    head: () => git(repo, env, ['rev-parse', 'HEAD']),
    commit(name) {
      writeFileSync(join(repo, `${name}.txt`), `${name}\n`);
      box.git('add', '-A');
      box.git('commit', '--quiet', '-m', name);
      return box.head();
    },
  };
  return box;
}

/** Writes dist/index.html and a build id as `npm run build` would. */
export function writeDist(box, { commit, version = '0.3.0', dirty = false }) {
  mkdirSync(box.dist, { recursive: true });
  writeFileSync(join(box.dist, 'index.html'), '<!doctype html>');
  writeFileSync(join(box.dist, 'build-id.json'), formatBuildId({ commit, version, dirty }));
}

/** Local bare remote; `ref` (if given) becomes its `main`. */
export function makeBare(box, name, ref) {
  const bare = join(box.dir, `${name}.git`);
  git(box.dir, box.env, ['init', '--quiet', '--bare', bare]);
  if (ref) box.git('push', '--quiet', bare, `${ref}:refs/heads/main`);
  return bare;
}

const which = (tool) => execFileSync('bash', ['-c', `command -v ${tool}`], { encoding: 'utf8' }).trim();

/**
 * Puts a `git` in front of the real one that logs every call; `cases` are bash case branches on "$*"
 * (e.g. `"rev-parse HEAD") exit 128 ;;`) that replace single subcommands.
 * @returns the PATH to use and a reader for the logged calls
 */
export function gitShim(box, cases = '') {
  const binDir = join(box.dir, 'shim');
  const log = join(box.dir, 'git.log');
  mkdirSync(binDir);
  writeFileSync(
    join(binDir, 'git'),
    `#!/usr/bin/env bash
echo "$*" >>"${log}"
case "$*" in
  ${cases}
esac
exec "${which('git')}" "$@"
`,
  );
  chmodSync(join(binDir, 'git'), 0o755);
  return {
    PATH: `${binDir}:${box.env.PATH}`,
    calls: () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : []),
  };
}

/**
 * Puts a `node` in front of the real one that exits with `status` for `deploy-lib.mjs is-production` only.
 * @returns the PATH to use
 */
export function failingTargetShim(box, status) {
  const binDir = join(box.dir, 'node-shim');
  mkdirSync(binDir);
  writeFileSync(
    join(binDir, 'node'),
    `#!/usr/bin/env bash
case "$*" in
  *" is-production "*) exit ${status} ;;
esac
exec "${process.execPath}" "$@"
`,
  );
  chmodSync(join(binDir, 'node'), 0o755);
  return `${binDir}:${box.env.PATH}`;
}

/** A PATH holding only the tools deploy.sh needs, without git. */
export function pathWithoutGit(box) {
  const binDir = join(box.dir, 'no-git');
  mkdirSync(binDir);
  symlinkSync(process.execPath, join(binDir, 'node'));
  for (const tool of ['bash', 'mktemp', 'sed', 'awk', 'tee', 'dirname', 'rm', 'cat']) {
    symlinkSync(which(tool), join(binDir, tool));
  }
  return binDir;
}

/**
 * Runs the repository's copy of deploy.sh as a preview delivery from a Mac (no GITHUB_* variables).
 * An override of `undefined` removes the variable.
 */
export async function runDeploy(box, overrides = {}) {
  const merged = {
    ...box.env,
    CLOUDFLARE_API_TOKEN: 'secret-token-value-1234',
    CLOUDFLARE_ACCOUNT_ID: 'secret-account-id-5678',
    PAGES_PROJECT: 'example-project',
    DEPLOY_BRANCH: 'feature/x',
    WRANGLER_BIN: box.bin,
    ...overrides,
  };
  for (const key of Object.keys(merged)) if (merged[key] === undefined) delete merged[key];
  try {
    const r = await run('bash', [join(box.repo, 'scripts/deploy/deploy.sh')], { cwd: box.repo, env: merged });
    return { code: 0, stdout: r.stdout, stderr: r.stderr };
  } catch (e) {
    return { code: e.code, stdout: e.stdout ?? '', stderr: e.stderr ?? '' };
  }
}

/** Logged Wrangler calls. */
export const calls = (box) => (existsSync(box.log) ? readFileSync(box.log, 'utf8').trim().split('\n') : []);
