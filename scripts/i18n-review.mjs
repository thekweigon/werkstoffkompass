#!/usr/bin/env node
// Review list for the French texts (US-012).
//   node scripts/i18n-review.mjs list [--since-approval] [--root <dir>]
//   node scripts/i18n-review.mjs stand [--root <dir>]
// Never overwrites an existing list (exit 1 with hint).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { collectRows, diffSince, parseApproval, parseList, renderList, stand } from './check.d/lib/i18n-review.mjs';

const args = process.argv.slice(2);
const cmd = args[0];
const ri = args.indexOf('--root');
const die = (msg) => {
  console.error(`  ✖ ${msg}`);
  process.exit(1);
};
const USAGE = 'Aufruf: node scripts/i18n-review.mjs list [--since-approval] | stand [--root <Verzeichnis>]';
if (ri > 0 && (!args[ri + 1] || args[ri + 1].startsWith('--'))) die(`--root ohne Wert. ${USAGE}`);
const root = resolve(ri > 0 ? args[ri + 1] : process.cwd());
const reviewDir = join(root, 'docs/review');

let rows;
try {
  rows = collectRows({ localesDir: join(root, 'src/i18n/locales') });
} catch (e) {
  die(`Prüfliste nicht erzeugt:\n${e.message.split('\n').map((l) => `    ${l}`).join('\n')}`);
}
const st = stand(rows);

if (cmd === 'stand') {
  console.log(st);
} else if (cmd === 'list') {
  let list = rows;
  let name = `fr-pruefliste-${st}.md`;
  let opts = { stand: st, mode: 'full' };
  if (args.includes('--since-approval')) {
    const file = join(reviewDir, 'fr-freigabe.md');
    if (!existsSync(file)) die('Kein Freigabe-Vermerk gefunden: docs/review/fr-freigabe.md');
    const approval = parseApproval(readFileSync(file, 'utf8'));
    if (approval.ergebnis !== 'freigegeben') die('Freigabe-Vermerk ohne „ergebnis: freigegeben“');
    if (!approval.stand) die('Freigabe-Vermerk ohne Angabe „stand:“');
    if (!approval.liste) die('Freigabe-Vermerk ohne Angabe „liste:“');
    if (!/^fr-pruefliste-[0-9a-f]{12}\.md$/.test(approval.liste))
      die(`Ungültiger Listenname im Freigabe-Vermerk: ${approval.liste} (erwartet fr-pruefliste-<stand>.md)`);
    const listFile = join(reviewDir, approval.liste);
    if (!existsSync(listFile)) die(`Freigegebene Liste fehlt: docs/review/${approval.liste}`);
    const approved = parseList(readFileSync(listFile, 'utf8'));
    if (approval.stand !== approved.stand)
      die(`Stand im Vermerk (${approval.stand}) passt nicht zur Liste (${approved.stand})`);
    if (stand(approved.rows) !== approved.stand)
      die(`Die freigegebene Liste ist verändert: aus den Zeilen berechneter Stand ${stand(approved.rows)} statt ${approved.stand}`);
    list = diffSince(approved.rows, rows);
    name = `fr-pruefliste-${st}-seit-${approved.stand}.md`;
    opts = { stand: st, mode: 'since', since: approved.stand };
  }
  const target = join(reviewDir, name);
  if (existsSync(target)) die(`${name} existiert bereits und wird nicht überschrieben (ausgefüllte Listen bleiben unverändert).`);
  mkdirSync(reviewDir, { recursive: true });
  writeFileSync(target, renderList(list, opts));
  console.log(`  ${name}: ${list.length} Zeilen (Stand ${st})`);
} else {
  die(USAGE);
}
