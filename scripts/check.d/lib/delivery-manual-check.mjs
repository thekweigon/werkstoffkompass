// Document check for the delivery from the Mac (stage 29, US-023/AK-6, AK-12; rules R1 to R5 in the plan):
//   R1 sections 1 to 8 of the manual exist, once each and in order
//   R2 every section has its command in a code block, and an "**Erwartet:**" line
//   R3 no token and no account id in the manual
//   R4 GitHub SSH addresses only with the placeholder <owner>/<repo>.git (manual, scripts/deploy, .env.example)
//   R5 the hosting manual links the delivery manual and no longer claims automatic rebuilds
//   node scripts/check.d/lib/delivery-manual-check.mjs [project-dir]
import { isMain } from './is-main.mjs';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const MANUAL = 'docs/manual/auslieferung-mac.md';
export const HOSTING = 'docs/manual/hosting-cloudflare.md';

// `code`: required inside a code block; `text`: required anywhere in the section
export const SECTIONS = [
  { title: '1. Richtigen Klon wählen und Herkunft prüfen', code: [/git remote -v/] },
  { title: '2. main per SSH direkt von GitHub holen', code: [/"\$DEPLOY_MAIN_URL"/, /\bmain\b/] },
  { title: '3. Commit mit dem Release-Tag vergleichen', code: [/git rev-parse/] },
  { title: '4. Abhängigkeiten installieren (npm ci)', code: [/^\s*npm ci\s*$/m, /npm ci --prefix scripts\/deploy/] },
  { title: '5. Bauen (npm run build)', code: [/npm run build/] },
  { title: '6. Cloudflare-Variablen setzen', code: [/read -rs/] },
  { title: '7. Ausliefern (deploy.sh)', code: [/scripts\/deploy\/deploy\.sh/] },
  { title: '8. Ergebnis prüfen', text: [/Update-Hinweis/] },
];

/** Splits into level 2 sections; headings inside code blocks do not count. */
function parseSections(text) {
  const sections = [];
  let current = null;
  let fenced = false;
  text.split(/\r?\n/).forEach((line, i) => {
    if (/^\s*```/.test(line)) {
      fenced = !fenced;
      if (fenced && current) current.blocks += 1;
      return;
    }
    if (!fenced && line.startsWith('## ')) {
      current = { title: line.slice(3).trim(), line: i + 1, blocks: 0, code: '', text: '', expected: false };
      sections.push(current);
      return;
    }
    if (!current) return;
    current.text += `${line}\n`;
    if (fenced) current.code += `${line}\n`;
    else if (line.startsWith('**Erwartet:**')) current.expected = true;
  });
  return sections;
}

/** R1 and R2. */
export function checkStructure(text, file = MANUAL) {
  const problems = [];
  const sections = parseSections(text);
  let previous = 0;
  for (const spec of SECTIONS) {
    const found = sections.filter((s) => s.title === spec.title);
    if (found.length === 0) {
      problems.push(`${file}:1: R1 Abschnitt "## ${spec.title}" fehlt`);
      continue;
    }
    const [section] = found;
    const at = `${file}:${section.line}:`;
    if (found.length > 1) problems.push(`${file}:${found[1].line}: R1 Abschnitt "## ${spec.title}" doppelt`);
    if (section.line < previous) problems.push(`${at} R1 Abschnitt "## ${spec.title}" steht an falscher Stelle`);
    previous = Math.max(previous, section.line);
    if (section.blocks === 0) problems.push(`${at} R2 kein Codeblock im Abschnitt "${spec.title}"`);
    for (const re of spec.code ?? []) {
      if (!re.test(section.code)) problems.push(`${at} R2 Befehl ${re.source} fehlt in einem Codeblock`);
    }
    for (const re of spec.text ?? []) {
      if (!re.test(section.text)) problems.push(`${at} R2 Angabe ${re.source} fehlt im Abschnitt`);
    }
    if (!section.expected) problems.push(`${at} R2 Zeile "**Erwartet:**" fehlt`);
  }
  return problems;
}

/** R3. The found value is never repeated in the message. */
export function checkSecrets(text, file = MANUAL) {
  const problems = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const bare = line.replace(/<[^<>]*>/g, '<>');
    const at = `${file}:${i + 1}: R3`;
    if (/[0-9a-f]{32,}|[A-Za-z0-9_-]{40,}/.test(bare)) {
      problems.push(`${at} lange Zeichenfolge, sieht wie Schlüssel oder Account-ID aus`);
    }
    if (/CLOUDFLARE_(?:API_TOKEN|ACCOUNT_ID)=(?!["']?<)["']?[^\s"'`]/.test(line)) {
      problems.push(`${at} Cloudflare-Variable mit Wert statt <Platzhalter>`);
    }
  });
  return problems;
}

/** R4. The rule names no repository: everything but the placeholder is rejected. */
export function checkAddresses(text, file) {
  const problems = [];
  text.split(/\r?\n/).forEach((line, i) => {
    for (const match of line.matchAll(/git@github\.com[:/]/g)) {
      if (!line.slice(match.index + match[0].length).startsWith('<owner>/<repo>.git')) {
        problems.push(`${file}:${i + 1}: R4 SSH-Adresse nur mit Platzhalter <owner>/<repo>.git`);
      }
    }
  });
  return problems;
}

/** R5. */
export function checkHosting(text, file = HOSTING) {
  const problems = [];
  if (!/\]\((?:\.\/)?auslieferung-mac\.md(?:#[^)]*)?\)/.test(text)) {
    problems.push(`${file}:1: R5 Verweis auf auslieferung-mac.md fehlt`);
  }
  text.split(/\r?\n/).forEach((line, i) => {
    if (line.includes('baut Cloudflare automatisch neu')) {
      problems.push(`${file}:${i + 1}: R5 veraltete Aussage "baut Cloudflare automatisch neu"`);
    }
  });
  return problems;
}

/** All rules on a project directory; a missing file is a finding. */
export function checkProject(dir) {
  const problems = [];
  const read = (file) => {
    try {
      return readFileSync(join(dir, file), 'utf8');
    } catch {
      problems.push(`${file}:1: Datei fehlt oder ist nicht lesbar`);
      return null;
    }
  };
  const manual = read(MANUAL);
  if (manual !== null) {
    problems.push(...checkStructure(manual), ...checkSecrets(manual), ...checkAddresses(manual, MANUAL));
  }
  const hosting = read(HOSTING);
  if (hosting !== null) problems.push(...checkHosting(hosting));
  let scripts = [];
  try {
    scripts = readdirSync(join(dir, 'scripts/deploy'))
      .filter((name) => /\.(sh|mjs)$/.test(name))
      .map((name) => `scripts/deploy/${name}`);
  } catch {
    problems.push('scripts/deploy:1: Ordner fehlt oder ist nicht lesbar');
  }
  for (const file of [...scripts, '.env.example']) {
    const text = read(file);
    if (text !== null) problems.push(...checkAddresses(text, file));
  }
  return problems;
}

if (isMain(import.meta.url)) {
  const problems = checkProject(process.argv[2] ?? '.');
  for (const p of problems) console.error(`  ✖ ${p}`);
  if (problems.length > 0) process.exit(1);
  console.log('  Anleitung Auslieferung in Ordnung');
}
