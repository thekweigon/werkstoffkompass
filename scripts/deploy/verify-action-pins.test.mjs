// Offline self-test of the pin verification logic (US-018/AK-10). Uses simulated `git ls-remote` output, no network.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { evaluatePin, parsePins, tagCommit, verify } from './verify-action-pins.mjs';

const SHA = '11d5960a326750d5838078e36cf38b85af677262';
const OTHER = '2222222222222222222222222222222222222222';
const TAGOBJ = '3333333333333333333333333333333333333333';

const pin = { file: 'ci.yml', line: 3, owner: 'actions', repo: 'checkout', sha: SHA, tag: 'v4.4.0' };

test('US-018/AK-10: parsePins reads owner, repo, sha and tag; skips local and docker references', () => {
  const text = [
    `      - uses: actions/checkout@${SHA} # v4.4.0`,
    `      - uses: owner/repo/sub/path@${SHA} # v1.2.3`,
    '      - uses: ./.github/actions/local',
    `      - uses: docker://alpine@sha256:${'a'.repeat(64)}`,
  ].join('\n');
  const { pins, problems } = parsePins('w.yml', text);
  assert.deepEqual(problems, []);
  assert.equal(pins.length, 2);
  assert.deepEqual(pins[0], { file: 'w.yml', line: 1, owner: 'actions', repo: 'checkout', sha: SHA, tag: 'v4.4.0' });
  assert.equal(pins[1].repo, 'repo');
});

test('US-018/AK-10: parsePins reports unpinned references and missing version comments', () => {
  const { pins, problems } = parsePins('w.yml', `- uses: actions/checkout@v4\n- uses: actions/cache@${SHA}\n`);
  assert.equal(pins.length, 0);
  assert.equal(problems.length, 2);
  assert.match(problems[0], /^w\.yml:1:/);
  assert.match(problems[1], /^w\.yml:2:.*Versionskommentar/);
});

test('US-018/AK-10: lightweight tag - the plain line is the commit', () => {
  assert.equal(tagCommit(`${SHA}\trefs/tags/v4.4.0\n`, 'v4.4.0'), SHA);
  assert.equal(evaluatePin(pin, `${SHA}\trefs/tags/v4.4.0\n`), null);
});

test('US-018/AK-10: annotated tag - the peeled ^{} line is the commit, not the tag object', () => {
  const out = `${TAGOBJ}\trefs/tags/v4.4.0\n${SHA}\trefs/tags/v4.4.0^{}\n`;
  assert.equal(tagCommit(out, 'v4.4.0'), SHA);
  assert.equal(evaluatePin(pin, out), null);
  // pinning the tag object instead of the commit is a mismatch
  assert.match(evaluatePin({ ...pin, sha: TAGOBJ }, out), /SHA stimmt nicht/);
});

test('US-018/AK-10: sha differing from the tag commit is reported with both values', () => {
  const e = evaluatePin(pin, `${OTHER}\trefs/tags/v4.4.0\n`);
  assert.match(e, /^ci\.yml:3:/);
  assert.ok(e.includes(OTHER) && e.includes(SHA));
});

test('US-018/AK-10: missing tag (empty output) or only a similar tag name is an error', () => {
  assert.match(evaluatePin(pin, ''), /existiert im Original-Repository nicht/);
  assert.match(evaluatePin(pin, `${SHA}\trefs/tags/v4.4.01\n`), /existiert im Original-Repository nicht/);
});

test('US-018/AK-10: verify returns errors for a mismatch and none for a match (simulated lookup)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'verify-pins-'));
  try {
    const file = join(dir, 'w.yml');
    writeFileSync(file, `- uses: actions/checkout@${SHA} # v4.4.0\n`);
    const log = console.log;
    console.log = () => {};
    try {
      assert.deepEqual(verify([file], () => `${SHA}\trefs/tags/v4.4.0\n`), { errors: [], networkErrors: [], checked: 1 });
    } finally {
      console.log = log;
    }
    const bad = verify([file], () => `${OTHER}\trefs/tags/v4.4.0\n`);
    assert.equal(bad.errors.length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('US-018/AK-10: failing lookup is a network error, not a match; same repo and tag is asked once', () => {
  const dir = mkdtempSync(join(tmpdir(), 'verify-pins-'));
  try {
    const file = join(dir, 'w.yml');
    writeFileSync(file, `- uses: actions/checkout@${SHA} # v4.4.0\n- uses: actions/checkout@${SHA} # v4.4.0\n`);
    let calls = 0;
    const r = verify([file], () => {
      calls++;
      throw new Error('unable to access');
    });
    assert.equal(calls, 1);
    assert.equal(r.checked, 0);
    assert.equal(r.networkErrors.length, 2);
    assert.deepEqual(r.errors, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
