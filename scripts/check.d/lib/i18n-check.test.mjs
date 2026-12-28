// Self-test of the translation check (run by scripts/check.d/25-i18n.sh via `node --test`).
// Works only in temporary copies, never in checked-in files.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, test } from 'node:test';
import { checkFormatSupport, checkI18n, updateLock } from './i18n-check.mjs';

let root;
let paths;
const write = (rel, data) => {
  const file = join(root, rel);
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, JSON.stringify(data));
};
const lang = (code, source, ns) => {
  write(`locales/${code}/meta.json`, { code, nativeName: code, status: source ? 'released' : 'beta', source });
  for (const [name, data] of Object.entries(ns)) write(`locales/${code}/${name}.json`, data);
};

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'i18n-check-'));
  paths = { localesDir: join(root, 'locales'), locksDir: join(root, 'locks'), catalogPath: join(root, 'catalog.json') };
  write('catalog.json', { groups: [{ id: 'steel' }], materials: [{ group: 'steel', composition: [{ element: 'C' }] }] });
  lang('de', true, {
    common: { title: 'Werkstoffkompass', hits_one: '{count} Treffer', hits_other: '{count} Treffer' },
    catalog: { group: { steel: 'Stähle' }, element: { C: 'Kohlenstoff' } },
  });
  lang('fr', false, {
    common: { title: 'Boussole des matériaux', hits_one: '{count} résultat', hits_other: '{count} résultats' },
    catalog: { group: { steel: 'Aciers' }, element: { C: 'Carbone' } },
  });
  updateLock(paths, 'fr');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

test('complete translations pass', () => {
  assert.deepEqual(checkI18n(paths).errors, []);
});

test('US-004/AK-6, US-014/AK-9: missing French UI key (title) fails and names the key', () => {
  lang('fr', false, { common: { hits_one: '{count} résultat', hits_other: '{count} résultats' } });
  assert.ok(checkI18n(paths).errors.some((e) => e.includes('fr/common.json → title')));
});

test('US-004/AK-6, US-016/AK-8: missing French catalog text (group, element) fails', () => {
  lang('fr', false, { catalog: { group: {}, element: { C: 'Carbone' } } });
  assert.ok(checkI18n(paths).errors.some((e) => e.includes('fr/catalog.json → group.steel')));
});

test('US-014/AK-9: empty French value in any namespace (title, catalog) fails', () => {
  lang('fr', false, {
    common: { title: ' ', hits_one: '{count} résultat', hits_other: '{count} résultats' },
    catalog: { group: { steel: '' }, element: { C: 'Carbone' } },
  });
  const errors = checkI18n(paths).errors;
  assert.ok(errors.some((e) => e.startsWith('leer') && e.includes('fr/common.json → title')));
  assert.ok(errors.some((e) => e.startsWith('leer') && e.includes('fr/catalog.json → group.steel')));
});

// Status line keys are derived from the real German source namespace `offline`.
const offlineSource = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../../src/i18n/locales/de/offline.json', import.meta.url)), 'utf8'),
);
const offlineKeys = Object.keys(offlineSource);

test('US-007/AK-9: missing French status line key (offline namespace) fails and names the key', () => {
  assert.ok(offlineKeys.length > 0);
  for (const key of offlineKeys) {
    lang('de', true, { offline: offlineSource });
    const fr = Object.fromEntries(offlineKeys.filter((k) => k !== key).map((k) => [k, `fr ${offlineSource[k]}`]));
    lang('fr', false, { offline: fr });
    updateLock(paths, 'fr');
    assert.ok(
      checkI18n(paths).errors.some((e) => e.includes(`fr/offline.json → ${key}`)),
      `missing key ${key} not reported`,
    );
  }
});

test('US-007/AK-9: empty French status line value (offline namespace) fails and names the key', () => {
  for (const key of offlineKeys) {
    lang('de', true, { offline: offlineSource });
    lang('fr', false, { offline: Object.fromEntries(offlineKeys.map((k) => [k, k === key ? '  ' : `fr ${offlineSource[k]}`])) });
    updateLock(paths, 'fr');
    assert.ok(
      checkI18n(paths).errors.some((e) => e.startsWith('leer') && e.includes(`fr/offline.json → ${key}`)),
      `empty key ${key} not reported`,
    );
  }
});

test('US-007/AK-9: complete French status line passes', () => {
  lang('de', true, { offline: offlineSource });
  lang('fr', false, { offline: Object.fromEntries(offlineKeys.map((k) => [k, `fr ${offlineSource[k]}`])) });
  updateLock(paths, 'fr');
  assert.deepEqual(checkI18n(paths).errors, []);
});

test('NFR-09: catalog group without source text fails', () => {
  write('catalog.json', { groups: [{ id: 'aluminium' }], materials: [] });
  assert.ok(checkI18n(paths).errors.some((e) => e.includes('de/catalog.json → group.aluminium')));
});

test('placeholder mismatch fails', () => {
  lang('fr', false, { common: { title: 'x', hits_one: '{n} résultat', hits_other: '{n} résultats' } });
  updateLock(paths, 'fr');
  assert.ok(checkI18n(paths).errors.some((e) => e.startsWith('Platzhalter')));
});

test('changed source text marks translation as stale until lock is regenerated', () => {
  lang('de', true, { common: { title: 'Werkstoff-Kompass', hits_one: '{count} Treffer', hits_other: '{count} Treffer' } });
  assert.ok(checkI18n(paths).errors.some((e) => e.startsWith('veraltet') && e.includes('title')));
  updateLock(paths, 'fr');
  assert.deepEqual(checkI18n(paths).errors, []);
});

test('NFR-11: an additional language is accepted by adding files only', () => {
  lang('xx', false, {
    common: { title: 'xx', hits_other: '{count} xx' },
    catalog: { group: { steel: 'xx' }, element: { C: 'xx' } },
  });
  updateLock(paths, 'xx');
  assert.deepEqual(checkI18n(paths).errors, []);
});

test('US-004/AK-11: language unknown to ICU fails and names the language; de and fr pass', () => {
  assert.deepEqual(checkFormatSupport(paths).errors, []);
  lang('aa', false, { common: { title: 'x' } });
  const errors = checkFormatSupport(paths).errors;
  assert.ok(errors.length > 0 && errors.every((e) => e.includes('"aa"')));
  assert.ok(!errors.some((e) => e.includes('"de"') || e.includes('"fr"')));
});

test('US-004/AK-11: the real registry has format rules for every language', () => {
  const real = { localesDir: fileURLToPath(new URL('../../../src/i18n/locales', import.meta.url)) };
  assert.deepEqual(checkFormatSupport(real).errors, []);
});
