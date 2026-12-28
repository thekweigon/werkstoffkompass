#!/usr/bin/env node
// Translation check (ADR-0003, NFR-09, NFR-11, US-004/AK-6).
//
// Layout:
//   src/i18n/locales/<lang>/meta.json        {"code","nativeName","status":"released"|"beta","source":bool}
//   src/i18n/locales/<lang>/<namespace>.json  nested or flat string values; plurals as key_one/key_other …
//   src/i18n/locks/<lang>/<namespace>.lock.json  {"<baseKey>": "<hash of source text>"} for non-source languages
//
// Usage:
//   node scripts/check.d/lib/i18n-check.mjs                     check (exit 1 on errors)
//   node scripts/check.d/lib/i18n-check.mjs --update-lock fr    mark all current fr texts as translated
//                                                                from the current source text (regenerate lock)
import { isMain } from './is-main.mjs';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { flatten, loadLanguages } from './i18n-load.mjs';
import { checkRelease } from './i18n-review.mjs';

// Re-exported for existing callers (the code lives in i18n-load.mjs to avoid an import cycle).
export { flatten, loadLanguages };

const PLURAL = /_(zero|one|two|few|many|other)$/;
const PLACEHOLDER = /\{(\w+)\}/g;

export const defaultPaths = (root = '.') => ({
  localesDir: join(root, 'src/i18n/locales'),
  locksDir: join(root, 'src/i18n/locks'),
  catalogPath: join(root, 'public/data/catalog.json'),
  reviewDir: join(root, 'docs/review'),
});

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

/** Group flat keys by base key (plural suffix removed): base -> {fullKey: text} */
function byBase(flat) {
  const groups = {};
  for (const [key, text] of Object.entries(flat)) {
    const base = key.replace(PLURAL, '');
    (groups[base] ??= {})[key] = text;
  }
  return groups;
}

const placeholders = (forms) =>
  [...new Set(Object.values(forms).flatMap((t) => [...t.matchAll(PLACEHOLDER)].map((m) => m[1])))].sort();

export const sourceHash = (forms) =>
  createHash('sha256')
    .update(JSON.stringify(Object.entries(forms).sort(([a], [b]) => a.localeCompare(b))))
    .digest('hex')
    .slice(0, 12);

export function checkI18n({ localesDir, locksDir, catalogPath, reviewDir }) {
  const errors = [];
  const warnings = [];
  const langs = loadLanguages(localesDir, errors);
  const sources = Object.entries(langs).filter(([, l]) => l.meta.source === true);
  if (sources.length !== 1) {
    errors.push(`genau eine Quellsprache (meta.source=true) erwartet, gefunden: ${sources.length}`);
    return { errors, warnings };
  }
  const [srcCode, src] = sources[0];

  // Catalog texts (groups, element names) must exist in the source language (US-004/AK-3, NFR-09).
  if (existsSync(catalogPath)) {
    const catalog = readJson(catalogPath);
    const ns = src.namespaces.catalog;
    if (!ns) errors.push(`${srcCode}/catalog.json fehlt (Texte für Werkstoffgruppen und Elemente)`);
    else {
      const groups = new Set((catalog.groups ?? []).map((g) => g.id));
      for (const m of catalog.materials ?? []) groups.add(m.group);
      const elements = new Set((catalog.materials ?? []).flatMap((m) => (m.composition ?? []).map((c) => c.element)));
      for (const g of groups) if (!ns[`group.${g}`]) errors.push(`fehlt: ${srcCode}/catalog.json → group.${g}`);
      for (const e of elements) if (!ns[`element.${e}`]) errors.push(`fehlt: ${srcCode}/catalog.json → element.${e}`);
    }
  }

  for (const [code, lang] of Object.entries(langs)) {
    if (code === srcCode) continue;
    for (const [nsName, srcFlat] of Object.entries(src.namespaces)) {
      const tgtFlat = lang.namespaces[nsName];
      if (!tgtFlat) {
        errors.push(`fehlt: ${code}/${nsName}.json (Namensraum)`);
        continue;
      }
      const srcBases = byBase(srcFlat);
      const tgtBases = byBase(tgtFlat);
      const lockFile = join(locksDir, code, `${nsName}.lock.json`);
      const lock = existsSync(lockFile) ? readJson(lockFile) : null;
      if (!lock) errors.push(`Lock fehlt: ${lockFile} (nach dem Übersetzen: --update-lock ${code})`);
      for (const [base, srcForms] of Object.entries(srcBases)) {
        const tgtForms = tgtBases[base];
        const isPlural = Object.keys(srcForms).some((k) => PLURAL.test(k));
        if (!tgtForms) {
          errors.push(`fehlt: ${code}/${nsName}.json → ${base}`);
          continue;
        }
        if (isPlural && !(`${base}_other` in tgtForms)) errors.push(`fehlt: ${code}/${nsName}.json → ${base}_other`);
        for (const [k, t] of Object.entries(tgtForms)) if (!t.trim()) errors.push(`leer: ${code}/${nsName}.json → ${k}`);
        const ps = placeholders(srcForms).join(',');
        const pt = placeholders(tgtForms).join(',');
        if (ps !== pt) errors.push(`Platzhalter: ${code}/${nsName}.json → ${base}: {${pt}} statt {${ps}}`);
        if (lock) {
          if (!(base in lock)) errors.push(`nicht bestätigt: ${code}/${nsName}.json → ${base} (--update-lock ${code})`);
          else if (lock[base] !== sourceHash(srcForms))
            errors.push(`veraltet: ${code}/${nsName}.json → ${base} (Quelltext ${srcCode} geändert)`);
        }
      }
      for (const base of Object.keys(tgtBases))
        if (!srcBases[base]) errors.push(`überzählig: ${code}/${nsName}.json → ${base} (nicht in ${srcCode})`);
    }
    for (const nsName of Object.keys(lang.namespaces))
      if (!src.namespaces[nsName]) errors.push(`überzählig: ${code}/${nsName}.json (Namensraum nicht in ${srcCode})`);
    if (lang.meta.status === 'beta') warnings.push(`${code}: Status beta (fachliche Prüfung durch einen Menschen offen)`);
  }
  // Release gate: status released needs a matching approval note (US-013/AK-2, AK-6).
  if (reviewDir)
    for (const [code, lang] of Object.entries(langs))
      if (code !== srcCode && lang.meta.status === 'released') errors.push(...checkRelease({ localesDir, reviewDir }, code).errors);
  return { errors, warnings };
}

/**
 * Format rules (US-004/AK-11): every language of the registry must be known to the JavaScript runtime
 * (Intl.NumberFormat and Intl.DateTimeFormat), otherwise Intl silently falls back to the system locale.
 * A language counts as supported if it or its base tag is returned. Uses the ICU data of this Node.
 */
export function checkFormatSupport({ localesDir }) {
  const errors = [];
  for (const code of Object.keys(loadLanguages(localesDir, errors))) {
    const base = code.split('-')[0];
    const known = (Ctor) => Ctor.supportedLocalesOf([code]).length > 0 || Ctor.supportedLocalesOf([base]).length > 0;
    const missing = [
      ['Intl.NumberFormat', Intl.NumberFormat],
      ['Intl.DateTimeFormat', Intl.DateTimeFormat],
    ].filter(([, c]) => !known(c));
    for (const [name] of missing) errors.push(`Formatregeln: Sprache "${code}" ist ${name} unbekannt (Formatierung fiele auf die Gerätesprache zurück)`);
  }
  return { errors };
}

export function updateLock({ localesDir, locksDir }, code) {
  const errors = [];
  const langs = loadLanguages(localesDir, errors);
  const src = Object.values(langs).find((l) => l.meta.source === true);
  if (!src || !langs[code] || langs[code].meta.source) throw new Error(`unbekannte Zielsprache: ${code}`);
  mkdirSync(join(locksDir, code), { recursive: true });
  for (const [nsName, srcFlat] of Object.entries(src.namespaces)) {
    const tgt = langs[code].namespaces[nsName];
    if (!tgt) continue;
    const tgtBases = byBase(tgt);
    const lock = {};
    for (const [base, forms] of Object.entries(byBase(srcFlat)).sort(([a], [b]) => a.localeCompare(b)))
      if (tgtBases[base]) lock[base] = sourceHash(forms);
    writeFileSync(join(locksDir, code, `${nsName}.lock.json`), JSON.stringify(lock, null, 2) + '\n');
  }
}

if (isMain(import.meta.url)) {
  const paths = defaultPaths(process.cwd());
  const i = process.argv.indexOf('--update-lock');
  if (i > 0) {
    updateLock(paths, process.argv[i + 1]);
    console.log(`Lock für ${process.argv[i + 1]} neu erzeugt.`);
    process.exit(0);
  }
  const { errors, warnings } = checkI18n(paths);
  errors.push(...checkFormatSupport(paths).errors);
  for (const w of warnings) console.log(`  ⚠ ${w}`);
  for (const e of errors) console.error(`  ✖ ${e}`);
  if (errors.length) process.exit(1);
  console.log('  Übersetzungen vollständig und aktuell.');
}
