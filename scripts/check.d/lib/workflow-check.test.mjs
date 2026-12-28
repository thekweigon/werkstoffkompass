// Self-test of the workflow check (stage 28). Works only in temporary copies.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkWorkflowText, checkWorkflows } from './workflow-check.mjs';

const SHA = '11d5960a326750d5838078e36cf38b85af677262';

test('US-017/AK-1: tag reference fails with file and line', () => {
  const errors = checkWorkflowText('ci.yml', 'steps:\n  - uses: actions/checkout@v4\n');
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^ci\.yml:2:/);
});

test('US-017/AK-1: branch reference and short SHA fail', () => {
  assert.equal(checkWorkflowText('a.yml', '- uses: actions/checkout@main').length, 1);
  assert.equal(checkWorkflowText('a.yml', '- uses: actions/checkout@11d5960').length, 1);
});

test('US-017/AK-1: full SHA with and without version comment passes', () => {
  assert.deepEqual(checkWorkflowText('a.yml', `- uses: actions/checkout@${SHA} # v4.4.0`), []);
  assert.deepEqual(checkWorkflowText('a.yml', `  uses: owner/repo/sub/path@${SHA} # v1.0.0`), []);
});

test('US-017/AK-1: local references and docker digests are exempt', () => {
  assert.deepEqual(checkWorkflowText('a.yml', '- uses: ./.github/actions/local'), []);
  assert.deepEqual(checkWorkflowText('a.yml', `- uses: docker://alpine@sha256:${'a'.repeat(64)}`), []);
  assert.equal(checkWorkflowText('a.yml', '- uses: docker://alpine:3').length, 1);
});

test('US-017/AK-1: uppercase hex is not a pinned SHA', () => {
  assert.equal(checkWorkflowText('a.yml', `- uses: actions/checkout@${SHA.toUpperCase()}`).length, 1);
});

test('US-017/AK-5: a new workflow file with a tag is detected', () => {
  const dir = mkdtempSync(join(tmpdir(), 'workflow-check-'));
  try {
    writeFileSync(join(dir, 'ok.yml'), `- uses: actions/checkout@${SHA} # v4.4.0\n`);
    assert.deepEqual(checkWorkflows(dir), []);
    writeFileSync(join(dir, 'new.yaml'), 'permissions: {}\njobs:\n  x:\n    steps:\n      - uses: actions/cache@v4\n');
    const errors = checkWorkflows(dir);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /new\.yaml:5:/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('US-017/AK-5: missing workflow directory yields no errors', () => {
  assert.deepEqual(checkWorkflows(join(tmpdir(), 'does-not-exist-workflow-check')), []);
});

// ---- US-018: guards W2 to W6 (fixtures are built in memory or in a temp dir, never in the repository tree) ----

const OK_WORKFLOW = `name: CI
on:
  push:
    branches: ['**']
  workflow_dispatch:
permissions:
  contents: read
jobs:
  quality-gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@${SHA} # v4.4.0
      - name: Gate
        run: scripts/check.sh
  deploy:
    needs: quality-gate
    runs-on: ubuntu-latest
    steps:
      - name: Deploy
        env:
          CLOUDFLARE_API_TOKEN: \${{ secrets.CLOUDFLARE_API_TOKEN }}
          BRANCH: \${{ github.ref_name }}
        run: scripts/deploy/deploy.sh
`;

/** Builds a workflow with a given jobs section (workflow-level permissions are fine). */
const withJobs = (jobs) => `permissions:\n  contents: read\njobs:\n${jobs}`;

test('US-018/AK-8: complete compliant workflow yields no errors', () => {
  assert.deepEqual(checkWorkflowText('ok.yml', OK_WORKFLOW), []);
});

test('US-018/AK-10: W2 external uses without version comment fails with file and line', () => {
  const errors = checkWorkflowText('ci.yml', `- uses: actions/checkout@${SHA}\n`);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^ci\.yml:1:.*Versionskommentar/);
});

test('US-018/AK-10: W2 other comments and malformed versions are not a version comment', () => {
  assert.equal(checkWorkflowText('a.yml', `- uses: actions/checkout@${SHA} # latest`).length, 1);
  assert.equal(checkWorkflowText('a.yml', `- uses: actions/checkout@${SHA} # v4`).length, 1);
});

test('US-018/AK-10: W2 version comment passes; local and docker-digest references need none', () => {
  assert.deepEqual(checkWorkflowText('a.yml', `- uses: actions/checkout@${SHA} # v4.4.0`), []);
  assert.deepEqual(checkWorkflowText('a.yml', `- uses: o/r/sub@${SHA} # v1.2.3-rc.1`), []);
  assert.deepEqual(checkWorkflowText('a.yml', '- uses: ./.github/actions/local'), []);
  assert.deepEqual(checkWorkflowText('a.yml', `- uses: docker://alpine@sha256:${'a'.repeat(64)}`), []);
});

test('US-018/AK-8: W3 pull_request_target and workflow_run triggers fail', () => {
  for (const trigger of ['pull_request_target', 'workflow_run']) {
    const errors = checkWorkflowText('t.yml', `on:\n  ${trigger}:\n    types: [completed]\npermissions:\n  contents: read\n`);
    assert.equal(errors.length, 1, trigger);
    assert.match(errors[0], /^t\.yml:2:/);
  }
  assert.equal(checkWorkflowText('t.yml', 'permissions: {}\non: [push, pull_request_target]\n').length, 1);
});

test('US-018/AK-8: W3 allowed triggers, comments and expressions do not fail', () => {
  const text = 'on:\n  pull_request:\n  push:\n# pull_request_target is forbidden\npermissions:\n  contents: read\n';
  assert.deepEqual(checkWorkflowText('t.yml', text), []);
  const expr = 'permissions:\n  contents: read\nenv:\n  X: ${{ github.event.workflow_run.id }}\n';
  assert.deepEqual(checkWorkflowText('t.yml', expr), []);
});

test('US-018/AK-8: W4 missing workflow-level permissions fails', () => {
  const errors = checkWorkflowText('p.yml', 'on: push\njobs:\n  a:\n    permissions:\n      contents: read\n');
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^p\.yml:1:.*permissions/);
});

test('US-018/AK-8: W4 write permission anywhere fails with its line', () => {
  const wf = (perm) => `permissions:\n  contents: read\njobs:\n  a:\n    permissions:\n      ${perm}\n`;
  for (const perm of ['contents: write', 'pull-requests: write', 'id-token: write']) {
    const errors = checkWorkflowText('p.yml', wf(perm));
    assert.equal(errors.length, 1, perm);
    assert.match(errors[0], /^p\.yml:6:/);
  }
  assert.equal(checkWorkflowText('p.yml', 'permissions: write-all\n').length, 1);
  assert.equal(checkWorkflowText('p.yml', 'permissions:\n  contents: write\n').length, 1);
});

test('US-018/AK-8: W4 read-only permissions at both levels pass', () => {
  const text = 'permissions:\n  contents: read\njobs:\n  a:\n    permissions:\n      actions: read\n';
  assert.deepEqual(checkWorkflowText('p.yml', text), []);
  assert.deepEqual(checkWorkflowText('p.yml', 'permissions: {}\n'), []);
});

test('US-018/AK-7: W5 secrets in a job without needs: quality-gate fails with file and line', () => {
  const text = withJobs(
    '  quality-gate:\n    steps:\n      - run: x\n  deploy:\n    steps:\n      - env:\n          T: ${{ secrets.TOKEN }}\n        run: x\n',
  );
  const errors = checkWorkflowText('s.yml', text);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^s\.yml:10:.*"deploy".*needs: quality-gate/);
});

test('US-018/AK-7: W5 needs on another job only, or secrets in the gate itself, fail', () => {
  const step = '    steps:\n      - env:\n          T: ${{ secrets.TOKEN }}\n        run: x\n';
  assert.equal(checkWorkflowText('s.yml', withJobs(`  lint:\n    steps: []\n  deploy:\n    needs: lint\n${step}`)).length, 1);
  assert.equal(checkWorkflowText('s.yml', withJobs(`  quality-gate:\n${step}`)).length, 1);
});

test('US-018/AK-7: W5 needs as scalar, flow list and block list pass', () => {
  const step = '    steps:\n      - env:\n          T: ${{ secrets.TOKEN }}\n        run: x\n';
  const job = (needs) => withJobs(`  quality-gate:\n    steps: []\n  deploy:\n${needs}${step}`);
  assert.deepEqual(checkWorkflowText('s.yml', job('    needs: quality-gate\n')), []);
  assert.deepEqual(checkWorkflowText('s.yml', job('    needs: [lint, quality-gate]\n')), []);
  assert.deepEqual(checkWorkflowText('s.yml', job('    needs:\n      - lint\n      - quality-gate\n')), []);
});

test('US-018/AK-7: W5 secrets on workflow level or in job-level env fail', () => {
  const wfLevel = 'permissions:\n  contents: read\nenv:\n  T: ${{ secrets.TOKEN }}\njobs:\n  quality-gate:\n    steps: []\n';
  const errors = checkWorkflowText('s.yml', wfLevel);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^s\.yml:4:/);
  const jobLevel = withJobs(
    '  quality-gate:\n    steps: []\n  deploy:\n    needs: quality-gate\n    env:\n      T: ${{ secrets.TOKEN }}\n    steps: []\n',
  );
  const jobErrors = checkWorkflowText('s.yml', jobLevel);
  assert.equal(jobErrors.length, 1);
  assert.match(jobErrors[0], /^s\.yml:9:/);
});

test('US-018/AK-7: W6 expression in single-line and block-scalar run fails with its line', () => {
  const single = withJobs('  a:\n    steps:\n      - run: echo ${{ github.ref_name }}\n');
  const e1 = checkWorkflowText('r.yml', single);
  assert.equal(e1.length, 1);
  assert.match(e1[0], /^r\.yml:6:/);
  for (const ind of ['|', '>', '|-']) {
    const block = withJobs(
      `  a:\n    steps:\n      - name: x\n        run: ${ind}\n          echo one\n          echo \${{ github.head_ref }}\n`,
    );
    const e2 = checkWorkflowText('r.yml', block);
    assert.equal(e2.length, 1, ind);
    assert.match(e2[0], /^r\.yml:9:/);
  }
});

test('US-018/AK-7: W6 values via env, expressions outside run and after the block pass', () => {
  const text = withJobs(
    "  a:\n    steps:\n      - name: x\n        env:\n          B: ${{ github.ref_name }}\n        run: |\n          echo \"$B\"\n\n          echo done\n        if: ${{ github.event_name == 'push' }}\n      - run: echo plain\n",
  );
  assert.deepEqual(checkWorkflowText('r.yml', text), []);
});

test('US-018/AK-7: W6 run block ends at the next line with equal or smaller indentation', () => {
  const text = withJobs('  a:\n    steps:\n      - run: |\n          echo ok\n        name: ${{ matrix.n }}\n');
  assert.deepEqual(checkWorkflowText('r.yml', text), []);
});

test('US-018/AK-8: guards run over a workflow directory in a temp copy', () => {
  const dir = mkdtempSync(join(tmpdir(), 'workflow-guards-'));
  try {
    writeFileSync(join(dir, 'ok.yml'), OK_WORKFLOW);
    assert.deepEqual(checkWorkflows(dir), []);
    writeFileSync(join(dir, 'bad.yml'), OK_WORKFLOW.replace('contents: read', 'contents: write'));
    const errors = checkWorkflows(dir);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /bad\.yml:7:/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
