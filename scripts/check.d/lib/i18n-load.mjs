// Loading of the text catalogs (src/i18n/locales). Shared by i18n-check.mjs and i18n-review.mjs;
// lives in its own module so the two do not import each other.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const STATUSES = ['released', 'beta'];
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

export function flatten(obj, prefix = '', out = {}, problems = []) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out, problems);
    else if (typeof v === 'string') out[key] = v;
    else problems.push(key);
  }
  return out;
}

export function loadLanguages(localesDir, errors) {
  const langs = {};
  for (const dir of readdirSync(localesDir, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const metaFile = join(localesDir, dir.name, 'meta.json');
    if (!existsSync(metaFile)) {
      errors.push(`${dir.name}/meta.json fehlt`);
      continue;
    }
    const meta = readJson(metaFile);
    if (meta.code !== dir.name) errors.push(`${dir.name}/meta.json: code "${meta.code}" passt nicht zum Ordner`);
    if (!meta.nativeName) errors.push(`${dir.name}/meta.json: nativeName fehlt`);
    if (!STATUSES.includes(meta.status)) errors.push(`${dir.name}/meta.json: status muss ${STATUSES.join('|')} sein`);
    const namespaces = {};
    for (const f of readdirSync(join(localesDir, dir.name))) {
      if (!f.endsWith('.json') || f === 'meta.json') continue;
      const problems = [];
      namespaces[f.replace(/\.json$/, '')] = flatten(readJson(join(localesDir, dir.name, f)), '', {}, problems);
      for (const p of problems) errors.push(`${dir.name}/${f} → ${p}: Wert muss Text sein`);
    }
    langs[dir.name] = { meta, namespaces };
  }
  return langs;
}
