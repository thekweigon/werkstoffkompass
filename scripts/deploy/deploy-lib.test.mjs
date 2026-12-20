// Self-test of the delivery tooling (stage 29, US-018). Offline: no Wrangler, no network, local test server only.
// Run: node --test scripts/deploy/deploy-lib.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isProduction, parseDeployOutput, parseProjectSubdomain } from './deploy-lib.mjs';

const run = promisify(execFile);
const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../..');
const deploySh = join(here, 'deploy.sh');
const smokeSh = join(here, 'smoke.sh');

// Recorded-style samples (Wrangler 4.x output shape; the first real run confirms them, see ADR-0010).
const DEPLOY_OUTPUT = [
  '▲ [WARNING] Warning: Your working directory is a git repo and has uncommitted changes',
  '✨ Success! Uploaded 12 files (3 already uploaded) (1.23 sec)',
  '',
  '✨ Uploading _headers',
  '🌎 Deploying...',
  '✨ Deployment complete! Take a peek over at https://1a2b3c4d.example-project.pages.dev',
  '✨ Deployment alias URL: https://feature-x.example-project.pages.dev',
].join('\n');
const LIST_OUTPUT = [
  '┌──────────────────┬────────────────────────────┬──────────────┬───────────────┐',
  '│ Project Name     │ Project Domains            │ Git Provider │ Last Modified │',
  '├──────────────────┼────────────────────────────┼──────────────┼───────────────┤',
  '│ other-project    │ other-project.pages.dev    │ No           │ 2 days ago    │',
  '├──────────────────┼────────────────────────────┼──────────────┼───────────────┤',
  '│ example-project  │ example-project.pages.dev  │ Yes          │ 1 day ago     │',
  '└──────────────────┴────────────────────────────┴──────────────┴───────────────┘',
].join('\n');

function tempDir(name) {
  return mkdtempSync(join(tmpdir(), `us018-${name}-`));
}

// ---------------------------------------------------------------- deploy-lib

test('US-018/AK-3: isProduction is true for main only', () => {
  assert.equal(isProduction('main'), true);
  for (const b of ['feature/x', 'main2', 'Main', 'feature/main', '', undefined]) {
    assert.equal(isProduction(b), false, String(b));
  }
});

test('US-018/AK-4: parseDeployOutput reads deployment and alias address from the output', () => {
  assert.deepEqual(parseDeployOutput(DEPLOY_OUTPUT), {
    url: 'https://1a2b3c4d.example-project.pages.dev',
    aliasUrl: 'https://feature-x.example-project.pages.dev',
  });
});

test('US-018/AK-4: parseDeployOutput handles colored output and a missing alias', () => {
  const colored = '\u001b[32m✨ Deployment complete! Take a peek over at https://9f8e7d6c.example-project.pages.dev\u001b[0m\n';
  assert.deepEqual(parseDeployOutput(colored), { url: 'https://9f8e7d6c.example-project.pages.dev', aliasUrl: null });
});

test('US-018/AK-4: parseDeployOutput throws without an address', () => {
  assert.throws(() => parseDeployOutput('✨ Success! Uploaded 1 files\nSomething else'), /pages\.dev/);
  assert.throws(() => parseDeployOutput(''), /pages\.dev/);
});

test('US-018/AK-12: parseProjectSubdomain finds the subdomain of the named project', () => {
  assert.equal(parseProjectSubdomain(LIST_OUTPUT, 'example-project'), 'example-project.pages.dev');
  assert.equal(parseProjectSubdomain(LIST_OUTPUT, 'other-project'), 'other-project.pages.dev');
});

test('US-018/AK-12: parseProjectSubdomain returns null for an unknown project or no table', () => {
  assert.equal(parseProjectSubdomain(LIST_OUTPUT, 'example-project-app'), null);
  assert.equal(parseProjectSubdomain('No projects found', 'example-project'), null);
  assert.equal(parseProjectSubdomain('', 'example-project'), null);
});

test('US-018/AK-12: parseProjectSubdomain reports a suffixed subdomain as is, and ignores custom domains', () => {
  const list = LIST_OUTPUT.replace('example-project.pages.dev', 'example-project-1ab.pages.dev, app.example.org');
  assert.equal(parseProjectSubdomain(list, 'example-project'), 'example-project-1ab.pages.dev');
});

// ---------------------------------------------------------------- deploy.sh with a Wrangler stand-in

/** Creates a fake wrangler plus a dist stub; returns paths. The fake logs every call and never touches the network. */
function fakeEnvironment({ list = LIST_OUTPUT, deployOutput = DEPLOY_OUTPUT } = {}) {
  const dir = tempDir('deploy');
  const dist = join(dir, 'dist');
  mkdirSync(dist);
  writeFileSync(join(dist, 'index.html'), '<!doctype html>');
  writeFileSync(join(dir, 'list.txt'), list);
  writeFileSync(join(dir, 'deploy.txt'), deployOutput);
  const log = join(dir, 'calls.log');
  const bin = join(dir, 'wrangler');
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
  return { dir, dist, log, bin, output: join(dir, 'out.txt'), summary: join(dir, 'summary.md') };
}

async function runDeploy(env, overrides = {}) {
  const base = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    CLOUDFLARE_API_TOKEN: 'secret-token-value-1234',
    CLOUDFLARE_ACCOUNT_ID: 'secret-account-id-5678',
    PAGES_PROJECT: 'example-project',
    DEPLOY_BRANCH: 'feature/x',
    WRANGLER_BIN: env.bin,
    DEPLOY_DIST: env.dist,
    GITHUB_SHA: '0123456789abcdef0123456789abcdef01234567',
    GITHUB_OUTPUT: env.output,
    GITHUB_STEP_SUMMARY: env.summary,
  };
  const merged = { ...base, ...overrides };
  for (const k of Object.keys(merged)) if (merged[k] === undefined) delete merged[k];
  try {
    const r = await run('bash', [deploySh], { cwd: root, env: merged });
    return { code: 0, stdout: r.stdout, stderr: r.stderr };
  } catch (e) {
    return { code: e.code, stdout: e.stdout ?? '', stderr: e.stderr ?? '' };
  }
}

const calls = (env) => (existsSync(env.log) ? readFileSync(env.log, 'utf8').trim().split('\n') : []);

test('US-018/AK-13: missing secret aborts before any Wrangler call, naming the variable but never a value', async () => {
  for (const missing of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID']) {
    const env = fakeEnvironment();
    const r = await runDeploy(env, { [missing]: undefined });
    assert.notEqual(r.code, 0, missing);
    assert.match(r.stderr, new RegExp(missing));
    assert.doesNotMatch(r.stdout + r.stderr, /secret-token-value|secret-account-id/);
    assert.deepEqual(calls(env), [], 'no Wrangler call before the secret check');
    rmSync(env.dir, { recursive: true, force: true });
  }
});

test('US-018/AK-13: empty secret counts as missing', async () => {
  const env = fakeEnvironment();
  const r = await runDeploy(env, { CLOUDFLARE_API_TOKEN: '' });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /CLOUDFLARE_API_TOKEN/);
  assert.deepEqual(calls(env), []);
  rmSync(env.dir, { recursive: true, force: true });
});

test('US-018/AK-12: production with a different subdomain aborts before the upload', async () => {
  const env = fakeEnvironment({ list: LIST_OUTPUT.replace('example-project.pages.dev', 'example-project-1ab.pages.dev') });
  const r = await runDeploy(env, { DEPLOY_BRANCH: 'main' });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /example-project-1ab\.pages\.dev/);
  assert.match(r.stderr, /example-project\.pages\.dev/);
  assert.ok(!calls(env).some((c) => c.startsWith('pages deploy')), 'no upload');
  rmSync(env.dir, { recursive: true, force: true });
});

test('US-018/AK-12: production with an unknown project subdomain aborts; PAGES_EXPECTED_SUBDOMAIN is honoured', async () => {
  const env = fakeEnvironment({ list: 'No projects found' });
  const r = await runDeploy(env, { DEPLOY_BRANCH: 'main' });
  assert.notEqual(r.code, 0);
  assert.ok(!calls(env).some((c) => c.startsWith('pages deploy')));
  const env2 = fakeEnvironment();
  const r2 = await runDeploy(env2, { DEPLOY_BRANCH: 'main', PAGES_EXPECTED_SUBDOMAIN: 'other.pages.dev' });
  assert.notEqual(r2.code, 0);
  rmSync(env.dir, { recursive: true, force: true });
  rmSync(env2.dir, { recursive: true, force: true });
});

test('US-018/AK-12: preview with a different subdomain only warns and still uploads', async () => {
  const env = fakeEnvironment({ list: LIST_OUTPUT.replace('example-project.pages.dev', 'example-project-1ab.pages.dev') });
  const r = await runDeploy(env);
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stderr, /example-project-1ab\.pages\.dev/);
  assert.ok(calls(env).some((c) => c.startsWith('pages deploy')));
  rmSync(env.dir, { recursive: true, force: true });
});

test('US-018/AK-2, AK-3: production uploads the artifact with branch main and the commit hash', async () => {
  const env = fakeEnvironment();
  const r = await runDeploy(env, { DEPLOY_BRANCH: 'main' });
  assert.equal(r.code, 0, r.stderr);
  const deploy = calls(env).find((c) => c.startsWith('pages deploy'));
  assert.ok(deploy);
  assert.match(deploy, new RegExp(`pages deploy ${env.dist} `));
  assert.match(deploy, /--project-name example-project /);
  assert.match(deploy, /--branch main /);
  assert.match(deploy, /--commit-hash 0123456789abcdef0123456789abcdef01234567/);
  rmSync(env.dir, { recursive: true, force: true });
});

test('US-018/AK-4: preview writes the real addresses to the step output and the job summary', async () => {
  const env = fakeEnvironment();
  const r = await runDeploy(env);
  assert.equal(r.code, 0, r.stderr);
  assert.match(calls(env).find((c) => c.startsWith('pages deploy')), /--branch feature\/x /);
  const out = readFileSync(env.output, 'utf8');
  assert.match(out, /^url=https:\/\/1a2b3c4d\.example-project\.pages\.dev$/m);
  assert.match(out, /^alias_url=https:\/\/feature-x\.example-project\.pages\.dev$/m);
  const summary = readFileSync(env.summary, 'utf8');
  assert.match(summary, /1a2b3c4d\.example-project\.pages\.dev/);
  assert.doesNotMatch(r.stdout + r.stderr + out + summary, /secret-token-value|secret-account-id/);
  rmSync(env.dir, { recursive: true, force: true });
});

test('US-018/AK-4: an upload without a readable address fails the run', async () => {
  const env = fakeEnvironment({ deployOutput: '✨ Success! Uploaded 1 files' });
  const r = await runDeploy(env);
  assert.notEqual(r.code, 0);
  rmSync(env.dir, { recursive: true, force: true });
});

test('US-018/AK-14: create_project creates the project only when it does not exist', async () => {
  const missing = fakeEnvironment({ list: 'No projects found' });
  const r1 = await runDeploy(missing, { CREATE_PROJECT: 'true', DEPLOY_BRANCH: 'main' });
  assert.ok(calls(missing).some((c) => c.startsWith('pages project create example-project --production-branch main')));
  // the fake list still has no project afterwards, so the production subdomain check aborts here; creation was the point
  assert.notEqual(r1.code, 0);

  const existing = fakeEnvironment();
  const r2 = await runDeploy(existing, { CREATE_PROJECT: 'true' });
  assert.equal(r2.code, 0, r2.stderr);
  assert.ok(!calls(existing).some((c) => c.startsWith('pages project create')), 'existing project stays untouched');

  const off = fakeEnvironment({ list: 'No projects found' });
  await runDeploy(off, { CREATE_PROJECT: 'false' });
  assert.ok(!calls(off).some((c) => c.startsWith('pages project create')));
  for (const e of [missing, existing, off]) rmSync(e.dir, { recursive: true, force: true });
});

test('US-018/AK-14: create_project does not create when the project list cannot be read', async () => {
  const env = fakeEnvironment();
  writeFileSync(env.bin, '#!/usr/bin/env bash\necho "$*" >>"' + env.log + '"\nexit 1\n');
  const r = await runDeploy(env, { CREATE_PROJECT: 'true' });
  assert.notEqual(r.code, 0);
  assert.ok(!calls(env).some((c) => c.startsWith('pages project create')));
  rmSync(env.dir, { recursive: true, force: true });
});

// ---------------------------------------------------------------- smoke.sh against a local test server

const metaCsp = /^const CSP = "(.*)";$/m.exec(readFileSync(join(root, 'vite.config.ts'), 'utf8'))[1];
const goodHeaders = {
  'Content-Security-Policy': `${metaCsp}; object-src 'none'; frame-ancestors 'none'`,
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
};

/** Starts a server; `mutate(path, headers)` may change status, headers and body per request. */
async function withServer(mutate, fn) {
  const server = createServer((req, res) => {
    const spec = { status: 200, headers: { ...goodHeaders }, body: '<!doctype html>' };
    if (req.url === '/sw.js') spec.headers = { ...spec.headers, 'Cache-Control': 'no-cache' };
    if (req.url === '/data/catalog.json') spec.body = JSON.stringify({ schemaVersion: '1.0.0', groups: [] });
    mutate(req.url, spec);
    res.writeHead(spec.status, spec.headers);
    res.end(spec.body);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try {
    return await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((r) => server.close(r));
  }
}

async function runSmoke(url, { sw = true } = {}) {
  const dist = tempDir('smoke');
  if (sw) writeFileSync(join(dist, 'sw.js'), '// stub');
  try {
    const r = await run('bash', [smokeSh, url], {
      cwd: root,
      env: { PATH: process.env.PATH, HOME: process.env.HOME, SMOKE_ATTEMPTS: '1', SMOKE_DELAY: '0', SMOKE_DIST: dist },
    });
    return { code: 0, stderr: r.stderr, stdout: r.stdout };
  } catch (e) {
    return { code: e.code, stderr: e.stderr ?? '', stdout: e.stdout ?? '' };
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
}

test('US-018/AK-5: smoke test is green for an address with correct headers, service worker and catalog', async () => {
  await withServer(
    () => {},
    async (url) => {
      const r = await runSmoke(url);
      assert.equal(r.code, 0, r.stderr);
    },
  );
});

const deviations = [
  ['status of / is not 200', (p, s) => p === '/' && (s.status = 500), /\/: Status 500/],
  ['CSP header missing', (p, s) => p === '/' && delete s.headers['Content-Security-Policy'], /Content-Security-Policy/],
  [
    'CSP does not start with the meta CSP',
    (p, s) => p === '/' && (s.headers['Content-Security-Policy'] = "default-src 'none'; frame-ancestors 'none'"),
    /Meta-CSP/,
  ],
  [
    'CSP without frame-ancestors',
    (p, s) => p === '/' && (s.headers['Content-Security-Policy'] = metaCsp),
    /frame-ancestors/,
  ],
  ['X-Frame-Options missing', (p, s) => p === '/' && delete s.headers['X-Frame-Options'], /X-Frame-Options/],
  ['nosniff missing', (p, s) => p === '/' && delete s.headers['X-Content-Type-Options'], /nosniff/],
  ['sw.js without no-cache', (p, s) => p === '/sw.js' && (s.headers['Cache-Control'] = 'max-age=3600'), /sw\.js.*no-cache/],
  ['sw.js not found', (p, s) => p === '/sw.js' && (s.status = 404), /sw\.js: Status 404/],
  ['catalog not reachable', (p, s) => p === '/data/catalog.json' && (s.status = 404), /catalog\.json: Status 404/],
  ['catalog invalid', (p, s) => p === '/data/catalog.json' && (s.body = '{"foo":'), /kein gültiger Katalog/],
];
for (const [name, mutate, message] of deviations) {
  test(`US-018/AK-6: smoke test fails and names the check when ${name}`, async () => {
    await withServer(mutate, async (url) => {
      const r = await runSmoke(url);
      assert.notEqual(r.code, 0);
      assert.match(r.stderr, message);
    });
  });
}

test('US-018/AK-6: without dist/sw.js only the sw.js check is skipped', async () => {
  await withServer(
    (p, s) => {
      if (p === '/sw.js') s.status = 404;
    },
    async (url) => {
      assert.equal((await runSmoke(url, { sw: false })).code, 0);
    },
  );
  await withServer(
    (p, s) => {
      if (p === '/data/catalog.json') s.status = 404;
    },
    async (url) => {
      assert.notEqual((await runSmoke(url, { sw: false })).code, 0);
    },
  );
});

test('US-018/AK-6: an unreachable address fails the smoke test', async () => {
  const r = await runSmoke('http://127.0.0.1:1');
  assert.notEqual(r.code, 0);
});

// ---------------------------------------------------------------- package and workflow shape (stage 29 relies on these)

test('US-018/AK-11: scripts/deploy pins Wrangler exactly and ships a lockfile', () => {
  const pkg = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8'));
  assert.match(pkg.dependencies.wrangler, /^\d+\.\d+\.\d+$/, 'exact version, no ^ or ~');
  assert.equal(pkg.private, true);
  assert.ok(existsSync(join(here, 'package-lock.json')));
  const lock = JSON.parse(readFileSync(join(here, 'package-lock.json'), 'utf8'));
  assert.equal(lock.packages['node_modules/wrangler'].version, pkg.dependencies.wrangler);
});

test('US-018/AK-1, AK-2, AK-8, AK-14, AK-15: ci.yml has the delivery structure required by ADR-0010', () => {
  const yml = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8')
    .split('\n')
    .filter((l) => !/^\s*#/.test(l))
    .join('\n');
  // TEMPORARY (PO decision 2026-12-16, until 2026-12-21 13:00): no push trigger, manual start only.
  // After that date: restore the push trigger in ci.yml and replace this block by the strict assertion
  //   assert.match(yml, /^on:\n {2}push:\n {4}branches: \['\*\*'\]/m);
  assert.match(yml, /^on:\n {2}workflow_dispatch:/m, 'only workflow_dispatch while the push trigger is suspended');
  assert.doesNotMatch(yml, /^ {2}(push|schedule|release|issues|issue_comment|repository_dispatch):/m);
  assert.match(yml, /^ {2}workflow_dispatch:/m);
  assert.match(yml, /^ {6}create_project:/m);
  assert.doesNotMatch(yml, /pull_request|workflow_run/);
  assert.match(yml, /^permissions:\n {2}contents: read$/m);
  assert.match(yml, /^concurrency:\n {2}group: ci-\$\{\{ github\.ref \}\}\n {2}cancel-in-progress: \$\{\{ github\.ref != 'refs\/heads\/main' \}\}/m);
  const deployJob = yml.slice(yml.indexOf('\n  deploy:'));
  assert.match(deployJob, /needs: quality-gate/);
  assert.match(deployJob, /github\.repository == 'thekweigon\/werkstoffkompass'/);
  assert.match(deployJob, /github\.event_name == 'push' \|\| github\.event_name == 'workflow_dispatch'/);
  assert.match(deployJob, /npm ci --prefix scripts\/deploy/);
  assert.doesNotMatch(deployJob, /^\s+run: npm ci$/m);
  assert.doesNotMatch(deployJob, /playwright|check\.sh|npx/);
  assert.equal((yml.match(/persist-credentials: false/g) ?? []).length, 2, 'both checkouts');
});
