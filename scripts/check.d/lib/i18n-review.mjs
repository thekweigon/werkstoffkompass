// Review list for the French texts (US-012, ADR-0003 "Änderung Release 2").
// Builds a deterministic markdown list (namespace, key, German source, French text) from the text catalogs.
// Loading and flattening come from i18n-load.mjs (no copy).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadLanguages } from './i18n-load.mjs';

const COLUMNS = ['Namensraum', 'Schlüssel', 'Deutsch', 'Französisch', 'Ergebnis', 'Anmerkung'];
const PLURAL_FORM = /_(zero|one|two|few|many|other)$/;

/** Collect one row per French key (plural forms one row each). Throws with namespace and key on gaps (AK-7). */
export function collectRows({ localesDir }, lang = 'fr') {
  const errors = [];
  const langs = loadLanguages(localesDir, errors);
  const src = Object.values(langs).find((l) => l.meta.source === true);
  const tgt = langs[lang];
  if (!src) errors.push('keine Quellsprache (meta.source=true) gefunden');
  if (!tgt) errors.push(`Sprache ${lang} nicht gefunden`);
  if (errors.length) throw new Error(errors.join('\n'));

  const rows = [];
  const problems = [];
  const nsNames = [...new Set([...Object.keys(src.namespaces), ...Object.keys(tgt.namespaces)])].sort();
  for (const ns of nsNames) {
    const srcFlat = src.namespaces[ns];
    const tgtFlat = tgt.namespaces[ns];
    if (!tgtFlat) {
      problems.push(`fehlt: ${lang}/${ns}.json (Namensraum)`);
      continue;
    }
    if (!srcFlat) {
      problems.push(`überzählig: ${lang}/${ns}.json (Namensraum nicht in Quellsprache)`);
      continue;
    }
    // Same rule as i18n-check.mjs: keys match by base (plural suffix removed); a plural source needs "<base>_other".
    const baseOf = (k) => k.replace(PLURAL_FORM, '');
    const tgtBases = new Set(Object.keys(tgtFlat).map(baseOf));
    const srcPlural = new Set(Object.keys(srcFlat).filter((k) => PLURAL_FORM.test(k)).map(baseOf));
    for (const key of Object.keys(srcFlat)) {
      const base = baseOf(key);
      if (!tgtBases.has(base)) problems.push(`fehlt: ${lang}/${ns}.json → ${key}`);
      else if (srcPlural.has(base) && key.endsWith('_other') && !(key in tgtFlat))
        problems.push(`fehlt: ${lang}/${ns}.json → ${key}`);
    }
    for (const [key, fr] of Object.entries(tgtFlat)) {
      // A language may need plural forms the source lacks; the source's "other" form (or the plain key) is the reference then.
      const de = srcFlat[key] ?? (PLURAL_FORM.test(key) ? (srcFlat[key.replace(PLURAL_FORM, '_other')] ?? srcFlat[key.replace(PLURAL_FORM, '')]) : undefined);
      if (de === undefined) problems.push(`überzählig: ${lang}/${ns}.json → ${key} (nicht in Quellsprache)`);
      else if (!de.trim()) problems.push(`leer: de/${ns}.json → ${key}`);
      else if (!fr.trim()) problems.push(`leer: ${lang}/${ns}.json → ${key}`);
      else rows.push({ ns, key, de, fr });
    }
  }
  if (problems.length) throw new Error(problems.join('\n'));
  return rows;
}

/** sha-256 (first 12 hex chars) over "ns\tkey\tde\tfr\n" lines. */
export function stand(rows) {
  const h = createHash('sha256');
  for (const r of rows) h.update(`${r.ns}\t${r.key}\t${r.de}\t${r.fr}\n`);
  return h.digest('hex').slice(0, 12);
}

const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
const unesc = (s) => s.replace(/<br>/g, '\n').replace(/\\(\\|\|)/g, '$1');

/** Render the review list. mode: 'full' | 'since' (with `since` = approved stand). */
export function renderList(rows, { stand: st, mode = 'full', since = '' }) {
  const out = [
    `# Prüfliste Französisch – Stand ${st}`,
    '',
    `- Stand: \`${st}\``,
    `- Zeilen: ${rows.length}`,
    `- Umfang: ${mode === 'since' ? `nur neue oder geänderte Texte seit der Freigabe (Stand \`${since}\`)` : 'alle französischen Texte'}`,
    '- Die Prüfung führt ein Mensch durch (Prüfung durch einen Menschen); das Skript prüft keine Sprachqualität.',
    '- Hinweise zur Prüfung:',
    '  - Fachbegriffe der Metallverarbeitung korrekt und üblich?',
    '  - Rechtschreibung und Grammatik, Platzhalter wie `{name}` unverändert?',
    '  - Einheitliche Wortwahl für gleiche Begriffe?',
    '  - Länge: passt der Text auf kleine Bildschirme?',
    '- Spalte „Ergebnis“: `in Ordnung` oder `Änderung`; bei „Änderung“ den Vorschlag in „Anmerkung“ eintragen.',
    '',
  ];
  if (rows.length === 0) {
    out.push('Keine neuen oder geänderten Texte seit der letzten Freigabe – nichts zu prüfen.', '');
    return out.join('\n');
  }
  out.push(`| ${COLUMNS.join(' | ')} |`, `|${COLUMNS.map(() => '---').join('|')}|`);
  for (const r of rows) out.push(`| ${esc(r.ns)} | ${esc(r.key)} | ${esc(r.de)} | ${esc(r.fr)} |  |  |`);
  out.push('');
  return out.join('\n');
}

const splitRow = (line) => {
  const cells = [];
  let cur = '';
  for (let i = 1; i < line.length; i++) {
    if (line[i] === '\\' && i + 1 < line.length) cur += line[i] + line[++i];
    else if (line[i] === '|') {
      cells.push(cur.trim());
      cur = '';
    } else cur += line[i];
  }
  return cells;
};

/** Parse a rendered list back into stand and rows (Ergebnis/Anmerkung are ignored). */
export function parseList(markdown) {
  const m = markdown.match(/^- Stand: `([0-9a-f]+)`/m);
  if (!m) throw new Error('Prüfliste ohne Stand im Kopf');
  const rows = [];
  for (const line of markdown.split('\n')) {
    if (!line.startsWith('| ') || line.startsWith(`| ${COLUMNS[0]} `)) continue;
    const c = splitRow(line);
    if (c.length < 4) continue;
    rows.push({ ns: unesc(c[0]), key: unesc(c[1]), de: unesc(c[2]), fr: unesc(c[3]) });
  }
  return { stand: m[1], rows };
}

/** Keys new or changed (German or French text) compared with the approved rows. */
export function diffSince(approvedRows, currentRows) {
  const old = new Map(approvedRows.map((r) => [`${r.ns}\t${r.key}`, r]));
  return currentRows.filter((r) => {
    const o = old.get(`${r.ns}\t${r.key}`);
    return !o || o.de !== r.de || o.fr !== r.fr;
  });
}

/**
 * Read the release note (docs/review/fr-freigabe.md): YAML front matter between the first two "---" lines
 * (plan US-013). Only that block is read; without front matter the old "key: value" lines serve as fallback.
 */
export function parseApproval(markdown) {
  const lines = markdown.replace(/^\uFEFF/, '').split(/\r?\n/);
  let block = lines;
  if (lines[0]?.trim() === '---') {
    const end = lines.findIndex((l, i) => i > 0 && l.trim() === '---');
    if (end > 0) block = lines.slice(1, end);
  }
  const data = {};
  for (const line of block) {
    const m = line.match(/^\s*(datum|stand|ergebnis|rolle|liste):\s*(.*?)\s*$/);
    if (!m || m[1] in data) continue;
    let v = m[2];
    if (/^(".*"|'.*')$/.test(v)) v = v.slice(1, -1);
    data[m[1]] = v.replace(/^`|`$/g, '');
  }
  return data;
}

/** Read docs/review/<lang>-freigabe.md; null if the note is missing (US-013). */
export function readApproval(reviewDir, lang = 'fr') {
  const file = join(reviewDir, `${lang}-freigabe.md`);
  return existsSync(file) ? parseApproval(readFileSync(file, 'utf8')) : null;
}

const MAX_KEYS = 20;
const keysText = (rows) =>
  rows.slice(0, MAX_KEYS).map((r) => `${r.ns} → ${r.key}`).join(', ') + (rows.length > MAX_KEYS ? ` … (+${rows.length - MAX_KEYS})` : '');

/**
 * Release gate (US-013/AK-1, AK-2, AK-3, AK-6): language status "released" needs an approval note whose stand
 * equals the current stand of the texts. Status "beta": no error (the warning comes from i18n-check).
 */
export function checkRelease({ localesDir, reviewDir }, lang = 'fr') {
  const errors = [];
  const metaFile = join(localesDir, lang, 'meta.json');
  if (!existsSync(metaFile)) return { errors };
  if (JSON.parse(readFileSync(metaFile, 'utf8')).status !== 'released') return { errors };

  let rows;
  try {
    rows = collectRows({ localesDir }, lang);
  } catch {
    return { errors }; // gaps are reported by i18n-check itself
  }
  const current = stand(rows);
  const where = `Freigabe ${lang}: Status released`;
  const noteName = `${lang}-freigabe.md`;
  const approval = readApproval(reviewDir, lang);
  if (!approval) {
    errors.push(`${where}, aber docs/review/${noteName} fehlt (aktueller Stand ${current}; zu prüfen: ${rows.length} Texte)`);
    return { errors };
  }
  if (approval.ergebnis !== 'freigegeben') errors.push(`${where}, aber Vermerk ohne „ergebnis: freigegeben“`);
  if (!approval.stand || !/^[0-9a-f]{12}$/.test(approval.stand)) {
    errors.push(`${where}, aber Vermerk ohne gültigen „stand:“ (12 Hex-Zeichen)`);
    return { errors };
  }
  if (!approval.datum || !approval.rolle) errors.push(`${where}: Vermerk braucht „datum:“ und „rolle:“`);
  const listName = approval.liste ?? '';
  const expectedList = `${lang}-pruefliste-${approval.stand}.md`;
  const listOk = listName === expectedList && existsSync(join(reviewDir, listName));
  if (!listOk)
    errors.push(`${where}: freigegebene Liste fehlt oder ungültig (liste: ${listName || 'nicht angegeben'}, erwartet: ${expectedList})`);
  if (approval.stand === current) return { errors };

  let detail = `Stand im Vermerk ${approval.stand}, aktuell ${current}`;
  if (listOk) {
    let approved = null;
    try {
      approved = parseList(readFileSync(join(reviewDir, listName), 'utf8'));
    } catch (e) {
      detail += `; die freigegebene Liste ${listName} ist nicht lesbar (${e.message})`;
    }
    if (!approved) {
      // reported above
    } else if (approved.stand === approval.stand && stand(approved.rows) === approval.stand) {
      const changed = diffSince(approved.rows, rows);
      const removed = approved.rows.filter((a) => !rows.some((r) => r.ns === a.ns && r.key === a.key));
      if (changed.length) detail += `; neu oder geändert seit der Freigabe: ${keysText(changed)}`;
      if (removed.length) detail += `; entfallen: ${keysText(removed)}`;
    } else detail += '; die freigegebene Liste passt nicht zum Stand im Vermerk';
  }
  errors.push(`${where}, Vermerk passt nicht zu den aktuellen Texten (${detail}); neue Prüfliste erzeugen, prüfen lassen, neuen Vermerk anlegen`);
  return { errors };
}
