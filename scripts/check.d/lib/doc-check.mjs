#!/usr/bin/env node
// Documentation check after the French release (US-013/AK-5): once French is "released", README, manual,
// architecture documentation and the release notes of the upcoming version must not call French beta/unchecked.
//
// Usage: node scripts/check.d/lib/doc-check.mjs [--root <dir>]
import { isMain } from './is-main.mjs';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

// One list of statements that are wrong once French is released (case-insensitive, within one sentence/line).
export const BETA_PATTERNS = [
  /franz(?:ö|oe)sisch[^.\n]*\b(?:beta|nicht (?:\w+ )?geprüft|ungeprüft|maschinennah)/i,
  /\b(?:beta|nicht (?:\w+ )?geprüft|ungeprüft)\b[^.\n]*franz(?:ö|oe)sisch/i,
  /fran(?:ç|c)ais[^.\n]*\bb(?:ê|e)ta\b/i,
];

const walk = (dir) =>
  !existsSync(dir)
    ? []
    : readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.md') ? [join(dir, e.name)] : [],
      );

const semver = (f) => (f.match(/(\d+)\.(\d+)\.(\d+)\.md$/) ?? []).slice(1).map(Number);
const cmp = (a, b) => {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
};

/** Files to check: README, manual, architecture docs and the newest release notes (older ones stay historical). */
export function docFiles(root) {
  const files = [join(root, 'README.md'), ...walk(join(root, 'docs/manual')), ...walk(join(root, 'docs/architecture'))];
  const notes = walk(join(root, 'docs/releases'))
    .filter((f) => semver(f).length === 3)
    .sort((a, b) => cmp(semver(a), semver(b)));
  if (notes.length) files.push(notes[notes.length - 1]);
  return files.filter((f) => existsSync(f));
}

export function checkDocs({ root = '.', lang = 'fr' } = {}) {
  const errors = [];
  const metaFile = join(root, 'src/i18n/locales', lang, 'meta.json');
  if (!existsSync(metaFile) || JSON.parse(readFileSync(metaFile, 'utf8')).status !== 'released') return { errors };
  for (const file of docFiles(root)) {
    readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .forEach((line, i) => {
        if (BETA_PATTERNS.some((p) => p.test(line)))
          errors.push(`${relative(root, file)}:${i + 1}: Aussage „Französisch sei Beta oder nicht geprüft“ trotz Status released: ${line.trim().slice(0, 100)}`);
      });
  }
  return { errors };
}

if (isMain(import.meta.url)) {
  const ri = process.argv.indexOf('--root');
  const { errors } = checkDocs({ root: resolve(ri > 0 ? process.argv[ri + 1] : process.cwd()) });
  for (const e of errors) console.error(`  ✖ ${e}`);
  if (errors.length) process.exit(1);
  console.log('  Doku ohne Beta-Aussage zu Französisch.');
}
