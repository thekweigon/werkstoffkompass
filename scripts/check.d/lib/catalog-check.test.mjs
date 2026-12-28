// Self-test of the catalog check (run by scripts/check.d/26-catalog.sh via `node --test`, from the repo root).
// Read-only: reads the checked-in fixtures, never writes. Expectations are derived from DATA_RULES and the
// fixture files, not hard-coded (US-015/AK-9 part b; part a lives in src/catalog/catalog.test.ts).
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { test } from 'node:test';
import {
  DATA_RULES,
  DESIGNATION_SYSTEMS,
  FIXTURES,
  normalizeTerm,
  problems,
  walk,
} from './catalog-check.mjs';

const ruleFixtures = (prefix) =>
  walk(FIXTURES, (n) => n.startsWith(prefix) && n.endsWith('.json')).map((file) => ({
    file,
    id: basename(file, '.json').slice(prefix.length),
  }));
const integrity = ruleFixtures('invalid-rule-');
const delivery = ruleFixtures('delivery-invalid-');

test('US-015/AK-9: every integrity rule has exactly one invalid-rule fixture and vice versa', () => {
  const expected = DATA_RULES.filter((r) => r.scope === 'integrity')
    .map((r) => r.id)
    .sort();
  assert.deepEqual(integrity.map((f) => f.id).sort(), expected);
});

test('US-015/AK-9: every delivery rule has exactly one delivery-invalid fixture and vice versa', () => {
  const expected = DATA_RULES.filter((r) => r.scope === 'delivery')
    .map((r) => r.id)
    .sort();
  assert.deepEqual(delivery.map((f) => f.id).sort(), expected);
});

test('US-015/AK-9: rule ids are unique and have a known scope', () => {
  const ids = DATA_RULES.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const r of DATA_RULES) assert.ok(['integrity', 'delivery'].includes(r.scope), r.id);
});

for (const { file, id } of [...integrity, ...delivery]) {
  test(`US-015/AK-9: stage 26 rejects ${basename(file)} with exactly rule ${id}`, () => {
    const found = problems(file);
    assert.ok(found.length > 0, 'fixture must be rejected');
    assert.ok(
      found.every((m) => m.includes(`: ${id}: `)),
      `only rule ${id} may be reported, got: ${found.join(' | ')}`,
    );
    assert.ok(found[0].startsWith(file) && found[0].includes('$.'), 'message names file and path');
  });
}

test('US-015/AK-9: all other invalid-*.json fixtures are rejected as well', () => {
  const others = walk(FIXTURES, (n) => n.startsWith('invalid-') && n.endsWith('.json'));
  assert.ok(others.length >= integrity.length);
  for (const f of others) assert.ok(problems(f).length > 0, f);
});

test('US-015/AK-8: future-minor.json is not checked by stage 26 (matches no pattern)', () => {
  const name = 'future-minor.json';
  assert.ok(
    !name.endsWith('.catalog.json') &&
      !name.startsWith('invalid-') &&
      !name.startsWith('delivery-invalid-'),
  );
  assert.equal(walk(FIXTURES, (n) => n === name).length, 1);
});

test('US-009/AK-12: designation-system is a delivery rule, unique-designation an integrity rule', () => {
  const scope = (id) => DATA_RULES.find((r) => r.id === id)?.scope;
  assert.equal(scope('designation-system'), 'delivery');
  assert.equal(scope('unique-designation'), 'integrity');
});

test('US-009/AK-12: message of unique-designation names material and system', () => {
  const [file] = walk(FIXTURES, (n) => n === 'invalid-rule-unique-designation.json');
  const [msg] = problems(file);
  const c = JSON.parse(readFileSync(file, 'utf8'));
  const dup = c.materials.find((m) => {
    const keys = (m.designations ?? []).map((d) => `${d.system}|${normalizeTerm(d.value)}`);
    return new Set(keys).size < keys.length;
  });
  const sys = dup.designations[0].system;
  assert.ok(msg.includes(dup.id) && msg.includes(`system ${sys}`), msg);
});

test('US-009/AK-12: message of designation-system names the material', () => {
  const [file] = walk(FIXTURES, (n) => n === 'delivery-invalid-designation-system.json');
  const [msg] = problems(file);
  const c = JSON.parse(readFileSync(file, 'utf8'));
  const bad = c.materials.find((m) =>
    (m.designations ?? []).some((d) => !DESIGNATION_SYSTEMS.includes(d.system)),
  );
  assert.ok(msg.includes(bad.id), msg);
});

test('US-009/AK-12: designations.catalog.json is valid (systems AISI/UNS/AA, spelling variants, 304 vs 304L)', () => {
  const [file] = walk(FIXTURES, (n) => n === 'designations.catalog.json');
  assert.deepEqual(problems(file), []);
  const c = JSON.parse(readFileSync(file, 'utf8'));
  const all = c.materials.flatMap((m) => m.designations ?? []);
  for (const s of DESIGNATION_SYSTEMS)
    assert.ok(
      all.some((d) => d.system === s),
      s,
    );
  assert.ok(c.materials.some((m) => !m.designations));
  const holders = (v) =>
    c.materials.filter((m) =>
      (m.designations ?? []).some((d) => d.system === 'AISI' && normalizeTerm(d.value) === v),
    );
  assert.ok(holders('304').length >= 2);
  assert.ok(holders('304l').length >= 1);
  assert.ok(holders('304').every((m) => !holders('304l').includes(m)));
});

test('US-009/AK-6: normalization removes case, whitespace, dots and hyphens', () => {
  assert.equal(normalizeTerm(' 304 '), normalizeTerm('304'));
  assert.equal(normalizeTerm('S 30400'), normalizeTerm('S30400'));
  assert.equal(normalizeTerm('s30400'), normalizeTerm('S30400'));
  assert.notEqual(normalizeTerm('304'), normalizeTerm('304L'));
});

test('US-009/AK-12: same value in different systems is not a duplicate', () => {
  const [file] = walk(FIXTURES, (n) => n === 'small.catalog.json');
  const c = JSON.parse(readFileSync(file, 'utf8'));
  const m = c.materials.find((x) => x.designations);
  m.designations.push({
    system: m.designations[0].system === 'UNS' ? 'AISI' : 'UNS',
    value: m.designations[0].value,
  });
  const tmp = join(mkdtempSync(join(tmpdir(), 'catalog-check-')), 'x.json');
  writeFileSync(tmp, JSON.stringify(c));
  assert.deepEqual(problems(tmp), []);
});
