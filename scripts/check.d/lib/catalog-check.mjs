#!/usr/bin/env node
// Catalog contract check (ADR-0002): JSON Schema (draft 2020-12, ajv) + semantic data rules.
// Checks public/data/catalog.json and all valid test fixtures src/test/fixtures/**/*.catalog.json.
// Fixtures: *.catalog.json must be valid; invalid-*.json (integrity violations, schema violations) and
// delivery-invalid-*.json (delivery rules) must be rejected. Rule ids (DATA_RULES) are shared with
// src/catalog/parseCatalog.ts (US-015); `invalid-rule-<id>.json` / `delivery-invalid-<id>.json` hold one
// violation per rule. future-minor.json matches no pattern and is deliberately not checked here.
// The demo catalog is delivered by an external team (docs/data/katalog-liefervertrag.md): while it is
// missing, it is skipped with a notice; with REQUIRE_CATALOG=1 (release) a missing catalog is an error.
import { isMain } from './is-main.mjs';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const SCHEMA = 'schemas/catalog/v1/catalog.schema.json';
const CATALOG = 'public/data/catalog.json';
export const FIXTURES = 'src/test/fixtures';
const CONTRACT = 'docs/data/katalog-liefervertrag.md';
const DEMO_RANGE = [30, 60];

// scope 'integrity': also enforced at runtime by parseCatalog (fixture invalid-rule-<id>.json).
// scope 'delivery': only enforced here (fixture delivery-invalid-<id>.json); parseCatalog accepts.
export const DATA_RULES = [
  { id: 'ref-group', scope: 'integrity' },
  { id: 'ref-source', scope: 'integrity' },
  { id: 'unique-material-id', scope: 'integrity' },
  { id: 'unique-material-number', scope: 'integrity' },
  { id: 'unique-element', scope: 'integrity' },
  { id: 'min-le-max', scope: 'integrity' },
  { id: 'single-balance', scope: 'integrity' },
  { id: 'unique-group-id', scope: 'integrity' },
  { id: 'unique-group-order', scope: 'integrity' },
  { id: 'unique-designation', scope: 'integrity' },
  { id: 'unique-source-id', scope: 'delivery' },
  { id: 'designation-system', scope: 'delivery' },
];

// Allowed designation systems (docs/data/katalog-liefervertrag.md, "Normsysteme"); exact spelling (US-009/AK-12).
export const DESIGNATION_SYSTEMS = ['AISI', 'UNS', 'AA'];

// Same comparison form as normalizeTerm in src/domain/search.ts (US-002/AK-2): lower case without
// whitespace, dots and hyphens. Duplicated on purpose: no shared code between node script and app.
export const normalizeTerm = (s) => s.toLowerCase().replace(/[\s.-]+/g, '');

const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
const errors = [];
const warnings = [];

if (!existsSync(SCHEMA)) {
  console.error(`  ✖ Schema fehlt: ${SCHEMA}`);
  process.exit(1);
}
const { default: Ajv2020 } = await import('ajv/dist/2020.js');
const { default: addFormats } = await import('ajv-formats');
const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
const validate = ajv.compile(readJson(SCHEMA));

export function walk(dir, match) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p, match) : match(f) ? [p] : [];
  });
}

// Returns rule violations as { rule, path, detail } (path in JSONPath style) and the unused sources.
export function dataRuleViolations(c) {
  const v = [];
  const add = (rule, path, detail) => v.push({ rule, path, detail });
  const groupIds = new Set();
  c.groups.forEach((g, i) => {
    if (groupIds.has(g.id)) add('unique-group-id', `$.groups[${i}]`, `duplicate group id ${g.id}`);
    groupIds.add(g.id);
  });
  const orders = new Set();
  c.groups.forEach((g, i) => {
    if (orders.has(g.order))
      add('unique-group-order', `$.groups[${i}]`, `duplicate group order ${g.order}`);
    orders.add(g.order);
  });
  const sourceIds = new Set();
  c.sources.forEach((s, i) => {
    if (sourceIds.has(s.id))
      add('unique-source-id', `$.sources[${i}]`, `duplicate source id ${s.id}`);
    sourceIds.add(s.id);
  });
  const used = new Set();
  const ids = new Set();
  const numbers = new Set();
  c.materials.forEach((m, i) => {
    const at = `$.materials[${i}]`;
    if (ids.has(m.id)) add('unique-material-id', at, `duplicate material id ${m.id}`);
    ids.add(m.id);
    if (numbers.has(m.number))
      add('unique-material-number', at, `duplicate material number ${m.number}`);
    numbers.add(m.number);
    if (!groupIds.has(m.group)) add('ref-group', at, `unknown group ${m.group} (material ${m.id})`);
    if (!sourceIds.has(m.sourceId))
      add('ref-source', at, `unknown source ${m.sourceId} (material ${m.id})`);
    used.add(m.sourceId);
    const els = new Set();
    let balance = 0;
    m.composition.forEach((e, j) => {
      const ep = `${at}.composition[${j}]`;
      if (els.has(e.element))
        add('unique-element', ep, `duplicate element ${e.element} (material ${m.id})`);
      els.add(e.element);
      if (e.balance) balance++;
      if (e.min !== undefined && e.max !== undefined && e.min > e.max)
        add('min-le-max', ep, `${e.element} min ${e.min} > max ${e.max} (material ${m.id})`);
    });
    if (balance > 1) add('single-balance', at, `more than one balance element (material ${m.id})`);
    const desig = new Set();
    (m.designations ?? []).forEach((d, j) => {
      const dp = `${at}.designations[${j}]`;
      if (!DESIGNATION_SYSTEMS.includes(d.system))
        add('designation-system', dp, `unknown designation system ${d.system} (material ${m.id})`);
      const key = `${d.system}\u0000${normalizeTerm(d.value)}`;
      if (desig.has(key))
        add(
          'unique-designation',
          dp,
          `duplicate designation ${d.system} ${d.value} (material ${m.id}, system ${d.system})`,
        );
      desig.add(key);
    });
  });
  const unused = [...sourceIds].filter((s) => !used.has(s));
  return { violations: v, unused };
}

function semantic(file, c) {
  if (!String(c.schemaVersion).startsWith('1.'))
    errors.push(
      `${file}: $.schemaVersion: schema-version: ${c.schemaVersion} passt nicht zu Schema v1`,
    );
  const { violations, unused } = dataRuleViolations(c);
  for (const x of violations) errors.push(`${file}: ${x.path}: ${x.rule}: ${x.detail}`);
  for (const s of unused) warnings.push(`${file}: Quelle ${s} wird nicht verwendet`);
  return c.materials.length;
}

// Returns the list of problems (schema or semantic) without recording them.
export function problems(file) {
  let data;
  try {
    data = readJson(file);
  } catch (e) {
    return [`${file}: kein gültiges JSON (${e.message})`];
  }
  if (!validate(data))
    return validate.errors.map((e) => `${file}: ${e.instancePath || '/'} ${e.message}`);
  const [e0, w0] = [errors.length, warnings.length];
  semantic(file, data);
  warnings.splice(w0);
  return errors.splice(e0);
}

function check(file, isDemo) {
  let data;
  try {
    data = readJson(file);
  } catch (e) {
    errors.push(`${file}: kein gültiges JSON (${e.message})`);
    return;
  }
  if (!validate(data)) {
    for (const e of validate.errors) errors.push(`${file}: ${e.instancePath || '/'} ${e.message}`);
    return;
  }
  const n = semantic(file, data);
  if (isDemo && (n < DEMO_RANGE[0] || n > DEMO_RANGE[1]))
    warnings.push(`${file}: ${n} Werkstoffe (Zielgröße Demokatalog ${DEMO_RANGE.join('–')})`);
  console.log(`  ${file}: ${n} Werkstoffe, schemagültig`);
}

function main() {
  if (existsSync(CATALOG)) check(CATALOG, true);
  else if (process.env.REQUIRE_CATALOG === '1')
    errors.push(
      `Katalog fehlt: ${CATALOG} (REQUIRE_CATALOG=1; Lieferung durch externes Team, siehe ${CONTRACT})`,
    );
  else
    console.log(
      `  ⏭  ${CATALOG} übersprungen: Katalog noch nicht geliefert (externes Team, siehe ${CONTRACT})`,
    );
  for (const f of walk(FIXTURES, (n) => n.endsWith('.catalog.json'))) check(f, false);
  const rejected = (n) =>
    (n.startsWith('invalid-') || n.startsWith('delivery-invalid-')) && n.endsWith('.json');
  for (const f of walk(FIXTURES, rejected)) {
    const found = problems(f);
    if (found.length)
      console.log(`  ${f}: abgelehnt wie erwartet (${found[0].slice(f.length + 2)})`);
    else errors.push(`${f}: absichtlich ungültiges Fixture wird nicht abgelehnt`);
  }
  for (const w of warnings) console.log(`  ⚠ ${w}`);
  for (const e of errors) console.error(`  ✖ ${e}`);
  if (errors.length === 0) console.log('  Katalogprüfung vollständig gelaufen.');
  process.exit(errors.length ? 1 : 0);
}

if (isMain(import.meta.url)) main();
