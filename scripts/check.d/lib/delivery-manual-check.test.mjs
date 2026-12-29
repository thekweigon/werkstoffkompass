// Self-test of the document check for the delivery manual (stage 29, US-023). Examples live in temporary folders.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkAddresses, checkHosting, checkProject, checkSecrets, checkStructure, HOSTING, MANUAL,
} from './delivery-manual-check.mjs';

const cli = fileURLToPath(new URL('delivery-manual-check.mjs', import.meta.url));
const root = fileURLToPath(new URL('../../..', import.meta.url));

const section = (title, command) => `## ${title}\n\n\`\`\`sh\n${command}\n\`\`\`\n\n**Erwartet:** gut.\n`;
const PARTS = [
  section('1. Richtigen Klon wählen und Herkunft prüfen', 'git remote -v'),
  section('2. main per SSH direkt von GitHub holen', 'git pull --ff-only "$DEPLOY_MAIN_URL" main'),
  section('3. Commit mit dem Release-Tag vergleichen', 'git rev-parse HEAD'),
  section('4. Abhängigkeiten installieren (npm ci)', 'npm ci\nnpm ci --prefix scripts/deploy'),
  section('5. Bauen (npm run build)', 'npm run build'),
  section('6. Cloudflare-Variablen setzen', 'read -rs "CLOUDFLARE_API_TOKEN?Schlüssel: "'),
  section('7. Ausliefern (deploy.sh)', 'DEPLOY_BRANCH=main scripts/deploy/deploy.sh'),
  section('8. Ergebnis prüfen', 'https://<projekt>.pages.dev/build-id.json') + 'Update-Hinweis prüfen.\n',
];
const manual = (parts = PARTS) => `# Anleitung\n\n${parts.join('\n')}`;
const lineOf = (text, part) => text.split('\n').indexOf(part) + 1;

test('US-023/AK-6: manual with all sections in order passes', () => {
  assert.deepEqual(checkStructure(manual()), []);
  assert.deepEqual(checkSecrets(manual()), []);
});

test('US-023/AK-6: a missing section fails with file and line', () => {
  for (let i = 0; i < PARTS.length; i++) {
    const problems = checkStructure(manual(PARTS.filter((_, k) => k !== i)));
    assert.equal(problems.length, 1, problems.join('\n'));
    assert.match(problems[0], new RegExp(`^${MANUAL}:1: R1 Abschnitt "## ${i + 1}\\. .*" fehlt$`));
  }
});

test('US-023/AK-6: reordered and doubled sections fail with file and line', () => {
  const swapped = manual([PARTS[0], PARTS[2], PARTS[1], ...PARTS.slice(3)]);
  const line = lineOf(swapped, '## 3. Commit mit dem Release-Tag vergleichen');
  assert.ok(checkStructure(swapped).some((p) => p.startsWith(`${MANUAL}:${line}: R1`) && /falscher Stelle/.test(p)));
  assert.ok(checkStructure(manual([...PARTS, PARTS[0]])).some((p) => /doppelt/.test(p)));
});

test('US-023/AK-6: a section without command, code block or expected result fails', () => {
  const broken = [
    [0, (s) => s.replace('git remote -v', 'ls'), /git remote -v/],
    [3, (s) => s.replace('npm ci\n', ''), /npm ci/],
    [6, (s) => s.replace(/```sh\n[\s\S]*?```/, 'scripts/deploy/deploy.sh'), /kein Codeblock/],
    [4, (s) => s.replace('**Erwartet:** gut.', 'gut.'), /Erwartet/],
    [7, (s) => s.replace('Update-Hinweis', 'Hinweis'), /Update-Hinweis/],
  ];
  for (const [index, change, message] of broken) {
    const text = manual(PARTS.map((p, i) => (i === index ? change(p) : p)));
    const line = lineOf(text, PARTS[index].split('\n')[0]);
    const problems = checkStructure(text);
    assert.ok(
      problems.some((p) => p.startsWith(`${MANUAL}:${line}: R2`) && message.test(p)),
      `${message}: ${problems.join('\n')}`,
    );
  }
});

test('US-023/AK-6: token or account id in the manual fails without repeating the value', () => {
  for (const secret of [
    'a1b2c3d4'.repeat(4),
    'Ab_9-'.repeat(8),
    'export CLOUDFLARE_API_TOKEN=abc123',
    'CLOUDFLARE_ACCOUNT_ID="abc123" scripts/deploy/deploy.sh',
  ]) {
    const problems = checkSecrets(`x\n${secret}\n`);
    assert.ok(problems.length > 0, secret);
    assert.match(problems[0], new RegExp(`^${MANUAL}:2: R3`));
    assert.ok(!problems.join().includes(secret));
  }
  assert.deepEqual(checkSecrets('export CLOUDFLARE_API_TOKEN=<Schlüssel>\nCLOUDFLARE_ACCOUNT_ID="<id>"\n'), []);
});

test('US-023/AK-6: a real SSH address fails, the placeholder passes', () => {
  assert.deepEqual(checkAddresses('git@github.com:<owner>/<repo>.git ssh://git@github.com/<owner>/<repo>.git', 'f'), []);
  for (const address of ['git@github.com:acme/tool.git', 'ssh://git@github.com/acme/tool.git']) {
    assert.match(checkAddresses(`x\n${address}`, 'f')[0], /^f:2: R4/);
  }
});

test('US-023/AK-7 (Teilnachweis): the manual reads the key with read -rs and never as a value in a command line', () => {
  const text = readFileSync(join(root, MANUAL), 'utf8');
  assert.match(text, /^read -rs "CLOUDFLARE_API_TOKEN\?/m);
  assert.match(text, /^read -rs "CLOUDFLARE_ACCOUNT_ID\?/m);
  assert.deepEqual(checkSecrets(text), []);
});

test('US-023/AK-12: hosting manual links the delivery manual and no longer claims automatic rebuilds', () => {
  assert.deepEqual(checkHosting('Siehe [Auslieferung vom Mac](auslieferung-mac.md).'), []);
  assert.match(checkHosting('Siehe auslieferung-mac.md.')[0], new RegExp(`^${HOSTING}:1: R5 Verweis`));
  const old = '[x](auslieferung-mac.md)\nNach dem Merge baut Cloudflare automatisch neu.';
  assert.match(checkHosting(old)[0], new RegExp(`^${HOSTING}:2: R5 veraltete`));
});

test('US-023/AK-6, AK-12: the manuals of this project pass all rules', () => {
  assert.deepEqual(checkProject(root), []);
});

test('US-023/AK-6: the command reports success with its end marker and findings with exit 1', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'us023-manual-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const files = {
    [MANUAL]: manual(),
    [HOSTING]: '[x](auslieferung-mac.md)\n',
    'scripts/deploy/a.sh': '#\n',
    '.env.example': '# DEPLOY_MAIN_URL=git@github.com:<owner>/<repo>.git\n',
  };
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(join(dir, dirname(file)), { recursive: true });
    writeFileSync(join(dir, file), content);
  }
  assert.match(execFileSync(process.execPath, [cli, dir], { encoding: 'utf8' }), /Anleitung Auslieferung in Ordnung/);
  writeFileSync(join(dir, 'scripts/deploy/a.sh'), '# git@github.com:acme/tool.git\n');
  const r = spawnSync(process.execPath, [cli, dir], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /scripts\/deploy\/a\.sh:1: R4/);
  assert.doesNotMatch(r.stdout, /in Ordnung/);
});

// Derived from deploy.sh so that a new or reworded message cannot be forgotten in the manual.
test('US-023/AK-7 (Teilnachweis): every abort message of deploy.sh is explained in the manual', () => {
  const script = readFileSync(join(root, 'scripts/deploy/deploy.sh'), 'utf8');
  // direct die/abort calls and the message variables they are composed of
  const found = [...script.matchAll(/(?:\b(?:die|abort) |\b(?:msg|id_problem|modified)=)"((?:\$\([^)]*\)|[^"])*)"/g)]
    .map((m) => m[1])
    // skip the definitions of abort() and strings that only pass a message variable on
    .filter((text) => text !== '' && !/^(\$\*|\$msg|\$modified|\$id_problem)/.test(text));
  const fragments = found.map((text) => text
    .split(/\$\([^)]*\)|\$\{[^}]*\}|\$\w+|\(| – |:/)
    .map((part) => part.trim())
    // the first wording of the message itself; what follows is the remedy printed by the script
    .find((part) => part.length >= 9));
  assert.ok(fragments.length >= 18, `messages found in deploy.sh:\n${fragments.join('\n')}`);
  const text = readFileSync(join(root, MANUAL), 'utf8').replaceAll('`', '');
  const help = text.slice(text.indexOf('## Wenn deploy.sh abbricht'));
  assert.deepEqual(fragments.filter((f) => !help.includes(f)), []);
});
