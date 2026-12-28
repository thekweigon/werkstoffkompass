// Self-test of the documentation check (US-013/AK-5). Works only in temporary directories.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { checkDocs } from './doc-check.mjs';

let root;
const write = (rel, text) => {
  const file = join(root, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
};
const status = (s) => write('src/i18n/locales/fr/meta.json', JSON.stringify({ code: 'fr', status: s }));

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'doc-check-'));
  write('README.md', 'Deutsch ist die Quelle, Französisch ist Beta.\n');
  write('docs/manual/bedienung.md', 'Hinweis: Die französischen Texte sind noch nicht fachlich geprüft (Beta).\n');
  write('docs/architecture/arc42.md', '| Französische Texte maschinennah | Status `beta` |\n');
  write('docs/architecture/adr/0003.md', 'Französisch gilt intern als `beta`.\n');
  write('docs/releases/0.1.0.md', '- Französisch ist Beta (fachlich nicht geprüft).\n');
  write('docs/releases/0.2.0.md', '- Französisch ist Beta.\n');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

test('US-013/AK-5 status beta: statements are allowed, no effect', () => {
  status('beta');
  assert.deepEqual(checkDocs({ root }).errors, []);
});

test('US-013/AK-5 status released: beta statements in README, manual, architecture and upcoming release notes fail', () => {
  status('released');
  const files = checkDocs({ root }).errors.map((e) => e.split(':')[0].replaceAll('\\', '/'));
  for (const f of ['README.md', 'docs/manual/bedienung.md', 'docs/architecture/arc42.md', 'docs/architecture/adr/0003.md', 'docs/releases/0.2.0.md'])
    assert.ok(files.includes(f), `${f} missing in ${files.join(', ')}`);
});

test('US-013/AK-5 status released: older release notes stay historical', () => {
  status('released');
  const files = checkDocs({ root }).errors.map((e) => e.split(':')[0].replaceAll('\\', '/'));
  assert.ok(!files.includes('docs/releases/0.1.0.md'));
});

test('US-013/AK-5 status released: cleaned documentation passes, French wording is caught too', () => {
  status('released');
  write('README.md', 'Deutsch ist die Quelle, Französisch ist fachlich geprüft.\n');
  write('docs/manual/bedienung.md', 'Die App gibt es auf Deutsch und Französisch.\n');
  write('docs/architecture/arc42.md', 'Status `beta` gilt für neue Sprachen.\n');
  write('docs/architecture/adr/0003.md', 'Neue Sprachen starten als `beta`.\n');
  write('docs/releases/0.2.0.md', '- Französisch ist freigegeben.\n');
  assert.deepEqual(checkDocs({ root }).errors, []);
  write('README.md', 'Le français est en bêta.\n');
  assert.equal(checkDocs({ root }).errors.length, 1);
});
