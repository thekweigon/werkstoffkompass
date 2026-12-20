// Self-test of the release gate for French (US-013, ADR-0003 "Änderung Release 2"). Works only in temporary directories.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { checkI18n, defaultPaths, updateLock } from './i18n-check.mjs';
import { checkRelease, collectRows, readApproval, renderList, stand } from './i18n-review.mjs';

let root;
const write = (rel, data) => {
  const file = join(root, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
};
const lang = (code, source, status, ns) => {
  write(`src/i18n/locales/${code}/meta.json`, { code, nativeName: code, status, source });
  for (const [name, data] of Object.entries(ns)) write(`src/i18n/locales/${code}/${name}.json`, data);
};
const DE = { common: { title: 'Werkstoffkompass', hello: 'Hallo' } };
const FR = { common: { title: 'Boussole', hello: 'Bonjour' } };
const setFr = (status, ns = FR) => {
  lang('fr', false, status, ns);
  updateLock(defaultPaths(root), 'fr');
};
const paths = () => ({ localesDir: join(root, 'src/i18n/locales'), reviewDir: join(root, 'docs/review') });
const currentRows = () => collectRows(paths());
/** Write the review list and, optionally, the approval note for the current texts; returns the stand. */
const approve = ({ note = true, ergebnis = 'freigegeben', extra = '' } = {}) => {
  const rows = currentRows();
  const st = stand(rows);
  write(`docs/review/fr-pruefliste-${st}.md`, renderList(rows, { stand: st }));
  if (note)
    write(
      'docs/review/fr-freigabe.md',
      `---\ndatum: 2026-12-20\nstand: ${st}\nergebnis: ${ergebnis}\nrolle: Fachprüfer\nliste: fr-pruefliste-${st}.md\n${extra}---\nKurzer Text.\n`,
    );
  return st;
};
const full = () => checkI18n(defaultPaths(root));

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'i18n-release-'));
  lang('de', true, 'released', DE);
  setFr('released');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

test('US-013/AK-1 matching approval note: status released passes, no beta warning', () => {
  approve();
  const r = full();
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.equal(readApproval(paths().reviewDir).ergebnis, 'freigegeben');
});

test('US-013/AK-1 status beta needs no note: warning as before, no error', () => {
  setFr('beta');
  const r = full();
  assert.deepEqual(r.errors, []);
  assert.equal(r.warnings.length, 1);
  assert.deepEqual(checkRelease(paths()).errors, []);
});

test('US-013/AK-2 status released without note fails', () => {
  const r = full();
  assert.ok(r.errors.some((e) => e.includes('fr-freigabe.md fehlt')), r.errors.join('\n'));
  assert.equal(readApproval(paths().reviewDir), null);
});

test('US-013/AK-2 note with wrong stand fails and names the changed keys', () => {
  approve();
  setFr('released', { common: { title: 'Boussole', hello: 'Salut' } });
  const errors = full().errors;
  assert.ok(errors.some((e) => e.includes('passt nicht') && e.includes('common → hello')), errors.join('\n'));
  assert.ok(!errors.some((e) => e.includes('common → title')));
});

test('US-013/AK-2 note with ergebnis other than freigegeben fails', () => {
  approve({ ergebnis: 'änderungen' });
  assert.ok(full().errors.some((e) => e.includes('ergebnis: freigegeben')));
});

test('US-013/AK-2 note without list file or with unsafe list name fails', () => {
  const st = approve();
  write('docs/review/fr-freigabe.md', `---\ndatum: 2026-12-20\nstand: ${st}\nergebnis: freigegeben\nrolle: Prüfer\nliste: ../x.md\n---\n`);
  assert.ok(full().errors.some((e) => e.includes('Liste fehlt oder ungültig')));
});

test('US-013/AK-2 note without stand fails', () => {
  write('docs/review/fr-freigabe.md', '---\ndatum: 2026-12-20\nergebnis: freigegeben\nrolle: Prüfer\n---\n');
  assert.ok(full().errors.some((e) => e.includes('ohne gültigen „stand:“')));
});

test('US-013/AK-3 change request: texts changed, lock and list regenerated, release only with note for the new stand', () => {
  const old = approve();
  setFr('released', { common: { title: 'Boussole', hello: 'Salut' } }); // texts adjusted, lock regenerated
  assert.ok(full().errors.length > 0, 'old note no longer valid');
  const next = approve({ note: false }); // new list, old note still points to the old stand
  assert.notEqual(next, old);
  assert.ok(full().errors.length > 0);
  approve(); // new note for the new stand
  assert.deepEqual(full().errors, []);
});

test('US-013/AK-6 new untested French text after release fails and names exactly the new keys', () => {
  approve();
  lang('de', true, 'released', { common: { ...DE.common, extra: 'Neu' } });
  setFr('released', { common: { ...FR.common, extra: 'Nouveau' } });
  const errors = full().errors;
  const msg = errors.find((e) => e.includes('neu oder geändert'));
  assert.ok(msg, errors.join('\n'));
  assert.ok(msg.includes('common → extra'));
  assert.ok(!msg.includes('common → title') && !msg.includes('common → hello'));
});

test('US-013/AK-6 changed German source text after release counts as changed', () => {
  approve();
  lang('de', true, 'released', { common: { ...DE.common, hello: 'Guten Tag' } });
  setFr('released');
  assert.ok(full().errors.some((e) => e.includes('common → hello')));
});

test('US-013/AK-2 note whose list is not the list of its own stand fails even if the stand is current', () => {
  const st = approve();
  const other = 'aaaaaaaaaaaa';
  write(`docs/review/fr-pruefliste-${other}.md`, 'x');
  write(
    'docs/review/fr-freigabe.md',
    `---\ndatum: 2026-12-20\nstand: ${st}\nergebnis: freigegeben\nrolle: Prüfer\nliste: fr-pruefliste-${other}.md\n---\n`,
  );
  const errors = full().errors;
  assert.ok(errors.some((e) => e.includes('Liste fehlt oder ungültig') && e.includes(`fr-pruefliste-${st}.md`)), errors.join('\n'));
});

test('US-013/AK-2 an unreadable approved list gives a clear message instead of a stack trace', () => {
  const st = approve();
  setFr('released', { common: { title: 'Boussole', hello: 'Salut' } });
  write(`docs/review/fr-pruefliste-${st}.md`, 'kaputt, kein Stand im Kopf');
  let errors;
  assert.doesNotThrow(() => (errors = full().errors));
  assert.ok(errors.some((e) => e.includes('nicht lesbar') && e.includes('Prüfliste ohne Stand')), errors.join('\n'));
  assert.ok(errors.some((e) => e.includes('passt nicht zu den aktuellen Texten')));
});
