// Self-test of the French review list (US-012). Works only in temporary directories.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { collectRows, diffSince, parseApproval, parseList, renderList, stand } from './i18n-review.mjs';

const CLI = join(dirname(fileURLToPath(import.meta.url)), '../../i18n-review.mjs');
let root;
const write = (rel, data) => {
  const file = join(root, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
};
const lang = (code, source, ns) => {
  write(`src/i18n/locales/${code}/meta.json`, { code, nativeName: code, status: source ? 'released' : 'beta', source });
  for (const [name, data] of Object.entries(ns)) write(`src/i18n/locales/${code}/${name}.json`, data);
};
const DE = {
  common: { title: 'Werkstoffkompass', hits_one: '{count} Treffer', hits_other: '{count} Treffer', pipe: 'a|b' },
  catalog: { group: { steel: 'Stähle' }, element: { C: 'Kohlenstoff' } },
};
const FR = {
  common: { title: 'Boussole', hits_one: '{count} résultat', hits_other: '{count} résultats', pipe: 'a|b' },
  catalog: { group: { steel: 'Aciers' }, element: { C: 'Carbone' } },
};
const approvalNote = (st, file, extra = '') =>
  `---\ndatum: 2026-12-20\nstand: ${st}\nergebnis: freigegeben\nrolle: Fachprüfer\nliste: ${file}\n${extra}---\nKurzer Text.\n`;
const cli = (...args) => spawnSync('node', [CLI, ...args, '--root', root], { encoding: 'utf8' });
const reviewFiles = () => (existsSync(join(root, 'docs/review')) ? readdirSync(join(root, 'docs/review')) : []);
const paths = () => ({ localesDir: join(root, 'src/i18n/locales') });
const count = (o) => Object.values(o).reduce((n, v) => n + (typeof v === 'object' ? count(v) : 1), 0);

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'i18n-review-'));
  lang('de', true, DE);
  lang('fr', false, FR);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

test('US-012/AK-1 list file with columns, one row per key', () => {
  const r = cli('list');
  assert.equal(r.status, 0, r.stderr);
  const [file] = reviewFiles();
  assert.match(file, /^fr-pruefliste-[0-9a-f]{12}\.md$/);
  const md = readFileSync(join(root, 'docs/review', file), 'utf8');
  assert.match(md, /\| Namensraum \| Schlüssel \| Deutsch \| Französisch \| Ergebnis \| Anmerkung \|/);
  assert.match(md, /\| catalog \| group\.steel \| Stähle \| Aciers \|  \|  \|/);
});

test('US-012/AK-2 row count equals key count of all namespaces incl. catalog', () => {
  const rows = collectRows(paths());
  assert.equal(rows.length, Object.values(FR).reduce((n, ns) => n + count(ns), 0));
  assert.equal(new Set(rows.map((r) => `${r.ns}/${r.key}`)).size, rows.length);
  assert.ok(rows.some((r) => r.ns === 'catalog'));
  assert.equal(parseList(renderList(rows, { stand: stand(rows) })).rows.length, rows.length);
});

test('US-012/AK-3 byte-identical output, fixed order', () => {
  const a = collectRows(paths());
  const b = collectRows(paths());
  assert.equal(renderList(a, { stand: stand(a) }), renderList(b, { stand: stand(b) }));
  assert.deepEqual(a.map((r) => r.ns), a.map((r) => r.ns).sort());
  assert.deepEqual(a.filter((r) => r.ns === 'common').map((r) => r.key), Object.keys(DE.common)); // file order
  const r1 = cli('list');
  assert.equal(r1.status, 0, r1.stderr);
  const [file] = reviewFiles();
  const first = readFileSync(join(root, 'docs/review', file));
  rmSync(join(root, 'docs/review', file));
  assert.equal(cli('list').status, 0);
  assert.deepEqual(readFileSync(join(root, 'docs/review', file)), first);
});

test('US-012/AK-4 placeholders unchanged, each plural form its own row, pipe escaped', () => {
  const rows = collectRows(paths());
  assert.equal(rows.find((r) => r.key === 'hits_one').fr, '{count} résultat');
  assert.equal(rows.find((r) => r.key === 'hits_other').fr, '{count} résultats');
  const md = renderList(rows, { stand: stand(rows) });
  assert.match(md, /\| a\\\|b \| a\\\|b \|/);
  assert.deepEqual(parseList(md).rows, rows);
});

test('US-012/AK-5 header with stand, row count, hints, human review', () => {
  const rows = collectRows(paths());
  const md = renderList(rows, { stand: stand(rows) });
  assert.match(md, new RegExp(`- Stand: \`${stand(rows)}\``));
  assert.match(md, new RegExp(`- Zeilen: ${rows.length}\\b`));
  for (const w of ['Fachbegriffe', 'Rechtschreibung', 'Einheitliche', 'Länge', 'Mensch']) assert.match(md, new RegExp(w));
  write('src/i18n/locales/fr/common.json', { ...FR.common, title: 'Autre' });
  assert.notEqual(stand(collectRows(paths())), stand(rows));
});

test('US-012/AK-6 existing list is never overwritten', () => {
  assert.equal(cli('list').status, 0);
  const [file] = reviewFiles();
  const p = join(root, 'docs/review', file);
  writeFileSync(p, readFileSync(p, 'utf8') + 'ausgefüllt\n');
  const before = readFileSync(p, 'utf8');
  const r = cli('list');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /nicht überschrieben/);
  assert.equal(readFileSync(p, 'utf8'), before);
});

test('US-012/AK-7 missing or empty text aborts with namespace and key, no file', () => {
  write('src/i18n/locales/fr/common.json', { title: 'Boussole', hits_one: '', hits_other: 'x', pipe: 'a|b' });
  let r = cli('list');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /common\.json → hits_one/);
  assert.deepEqual(reviewFiles(), []);
  write('src/i18n/locales/fr/common.json', { title: 'Boussole' });
  r = cli('list');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /common\.json → hits_other/);
  assert.deepEqual(reviewFiles(), []);
});

test('US-012/AK-8 since approval lists only new or changed keys', () => {
  assert.equal(cli('list').status, 0);
  const [file] = reviewFiles();
  const rows = collectRows(paths());
  write('docs/review/fr-freigabe.md', approvalNote(stand(rows), file));
  // unchanged: list without rows and with a note
  let r = cli('list', '--since-approval');
  assert.equal(r.status, 0, r.stderr);
  let out = reviewFiles().find((f) => f.includes('-seit-'));
  assert.ok(out);
  let md = readFileSync(join(root, 'docs/review', out), 'utf8');
  assert.match(md, /Zeilen: 0/);
  assert.match(md, /nichts zu prüfen/);
  rmSync(join(root, 'docs/review', out));
  // one changed, one new
  write('src/i18n/locales/de/common.json', { ...DE.common, neu: 'Neu' });
  write('src/i18n/locales/fr/common.json', { ...FR.common, title: 'Compas', neu: 'Nouveau' });
  r = cli('list', '--since-approval');
  assert.equal(r.status, 0, r.stderr);
  out = reviewFiles().find((f) => f.includes('-seit-'));
  md = readFileSync(join(root, 'docs/review', out), 'utf8');
  assert.deepEqual(parseList(md).rows.map((x) => x.key), ['title', 'neu']);
  assert.equal(diffSince(rows, collectRows(paths())).length, 2);
});

test('US-012/AK-5 stand command prints the stand', () => {
  const r = cli('stand');
  assert.equal(r.stdout.trim(), stand(collectRows(paths())));
});

test('US-012/AK-8 approval note: front matter only, text lines ignored, YAML quotes removed', () => {
  const md = `---\ndatum: "2026-12-20"\nstand: 'abc123abc123'\nergebnis: freigegeben\nrolle: Fachprüfer\nliste: fr-pruefliste-abc123abc123.md\n---\nText.\n- liste: x\n- stand: ffffffffffff\nergebnis: abgelehnt\n`;
  assert.deepEqual(parseApproval(md), {
    datum: '2026-12-20',
    stand: 'abc123abc123',
    ergebnis: 'freigegeben',
    rolle: 'Fachprüfer',
    liste: 'fr-pruefliste-abc123abc123.md',
  });
});

const listWithApproval = (mut = (n) => n) => {
  if (!reviewFiles().length) assert.equal(cli('list').status, 0);
  const [file] = reviewFiles().filter((f) => !f.includes('-seit-') && f !== 'fr-freigabe.md');
  const st = stand(collectRows(paths()));
  write('docs/review/fr-freigabe.md', mut(approvalNote(st, file)));
  return file;
};

test('US-012/AK-8 since approval requires ergebnis freigegeben and stand', () => {
  listWithApproval((n) => n.replace('ergebnis: freigegeben', 'ergebnis: abgelehnt'));
  let r = cli('list', '--since-approval');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /ergebnis: freigegeben/);
  listWithApproval((n) => n.replace(/stand: .*\n/, ''));
  r = cli('list', '--since-approval');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /stand:/);
  assert.equal(reviewFiles().filter((f) => f.includes('-seit-')).length, 0);
});

test('US-012/AK-8 since approval rejects stand mismatch and tampered list', () => {
  const file = listWithApproval((n) => n.replace(/stand: .*\n/, 'stand: 000000000000\n'));
  let r = cli('list', '--since-approval');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /passt nicht/);
  // list edited so that its rows no longer match the stand in its header
  listWithApproval();
  const p = join(root, 'docs/review', file);
  writeFileSync(p, readFileSync(p, 'utf8').replace('Aciers', 'Changé'));
  r = cli('list', '--since-approval');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /verändert/);
});

test('US-012/AK-8 since approval rejects unsafe list path', () => {
  assert.equal(cli('list').status, 0);
  const st = stand(collectRows(paths()));
  write('docs/review/fr-freigabe.md', approvalNote(st, '../../etc/passwd'));
  const r = cli('list', '--since-approval');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Ungültiger Listenname/);
});

test('US-012/AK-1 --root without value prints usage, no TypeError', () => {
  const r = spawnSync('node', [CLI, 'list', '--root'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /--root ohne Wert/);
  assert.doesNotMatch(r.stderr, /TypeError/);
});

test('US-012/AK-4 plural form only in French: row present, German reference is the other form', () => {
  write('src/i18n/locales/fr/common.json', { ...FR.common, hits_many: '{count} résultats (many)' });
  const rows = collectRows(paths());
  const row = rows.find((r) => r.key === 'hits_many');
  assert.ok(row);
  assert.equal(row.de, DE.common.hits_other);
});

test('US-012/AK-4 source without plural, French with _one: row with German plain text, no abort', () => {
  write('src/i18n/locales/de/common.json', { title: 'Werkstoffkompass', x: 'Eintrag' });
  write('src/i18n/locales/fr/common.json', { title: 'Boussole', x_one: 'entrée', x_other: 'entrées' });
  const rows = collectRows(paths());
  assert.deepEqual(rows.filter((r) => r.key.startsWith('x')).map((r) => [r.key, r.de]), [['x_one', 'Eintrag'], ['x_other', 'Eintrag']]);
  write('src/i18n/locales/fr/common.json', { title: 'Boussole', x_one: 'entrée' });
  assert.equal(collectRows(paths()).find((r) => r.key === 'x_one').de, 'Eintrag');
});
