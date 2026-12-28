import type { Catalog, CompositionEntry, Designation, Material, Source } from '../domain/catalog';
import { normalizeTerm } from '../domain/search';
import { CatalogLoadError } from './errors';

type Obj = Record<string, unknown>;

function fail(path: string, why: string): never {
  throw new CatalogLoadError('format', `Invalid catalog at ${path}: ${why}`);
}

function obj(v: unknown, path: string): Obj {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) fail(path, 'object expected');
  return v as Obj;
}

function arr(v: unknown, path: string): unknown[] {
  if (!Array.isArray(v)) fail(path, 'array expected');
  return v;
}

function str(o: Obj, key: string, path: string): string {
  const v = o[key];
  if (typeof v !== 'string' || v.length === 0) fail(`${path}.${key}`, 'non-empty string expected');
  return v;
}

function percent(o: Obj, key: string, path: string): number {
  const v = o[key];
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100) {
    fail(`${path}.${key}`, 'number between 0 and 100 expected');
  }
  return v;
}

function parseComposition(v: unknown, path: string): CompositionEntry {
  const o = obj(v, path);
  const element = str(o, 'element', path);
  // Unknown fields are ignored (forward compatible, ADR-0002); only known fields are evaluated.
  const hasBalance = 'balance' in o;
  const hasValue = 'value' in o;
  const hasMin = 'min' in o;
  const hasMax = 'max' in o;
  if (hasBalance) {
    if (o.balance !== true || hasValue || hasMin || hasMax) {
      fail(path, 'balance must be true and stand alone');
    }
    return { element, balance: true };
  }
  if (hasValue) {
    if (hasMin || hasMax) fail(path, 'value must stand alone');
    return { element, value: percent(o, 'value', path) };
  }
  if (!hasMin && !hasMax) fail(path, 'one of min, max, value or balance expected');
  const entry: { element: string; min?: number; max?: number } = { element };
  if (hasMin) entry.min = percent(o, 'min', path);
  if (hasMax) entry.max = percent(o, 'max', path);
  return entry;
}

function parseMaterial(v: unknown, path: string): Material {
  const o = obj(v, path);
  const composition = arr(o.composition, `${path}.composition`);
  if (composition.length === 0) fail(`${path}.composition`, 'at least one entry expected');
  const material: Material = {
    id: str(o, 'id', path),
    number: str(o, 'number', path),
    name: str(o, 'name', path),
    group: str(o, 'group', path),
    standard: str(o, 'standard', path),
    composition: composition.map((c, i) => parseComposition(c, `${path}.composition[${i}]`)),
    sourceId: str(o, 'sourceId', path),
  };
  if (o.designations !== undefined) {
    material.designations = arr(o.designations, `${path}.designations`).map((d, i): Designation => {
      const p = `${path}.designations[${i}]`;
      const od = obj(d, p);
      return { system: str(od, 'system', p), value: str(od, 'value', p) };
    });
  }
  return material;
}

function parseSource(v: unknown, path: string): Source {
  const o = obj(v, path);
  return {
    id: str(o, 'id', path),
    title: str(o, 'title', path),
    publisher: str(o, 'publisher', path),
    url: str(o, 'url', path),
    license: str(o, 'license', path),
    accessed: str(o, 'accessed', path),
  };
}

/**
 * Second pass: integrity rules shared with check stage 26 (scripts/check.d/lib/catalog-check.mjs).
 * The delivery rule `designation-system` (AISI, UNS, AA) is checked only in stage 26, not at runtime.
 * Rule ids: ref-group, ref-source, unique-material-id, unique-material-number, unique-element,
 * min-le-max, single-balance, unique-group-id, unique-group-order, unique-designation.
 * Message format: "Invalid catalog at <path>: <rule-id>: <detail>".
 */
function checkIntegrity(catalog: Catalog): void {
  const groupIds = new Set<string>();
  const orders = new Set<number>();
  catalog.groups.forEach((g, i) => {
    const p = `$.groups[${i}]`;
    if (groupIds.has(g.id)) fail(`${p}.id`, `unique-group-id: duplicate group id "${g.id}"`);
    groupIds.add(g.id);
    if (orders.has(g.order)) fail(`${p}.order`, `unique-group-order: duplicate order ${g.order}`);
    orders.add(g.order);
  });
  const sourceIds = new Set(catalog.sources.map((s) => s.id));
  const ids = new Set<string>();
  const numbers = new Set<string>();
  catalog.materials.forEach((m, i) => {
    const p = `$.materials[${i}]`;
    if (ids.has(m.id)) fail(`${p}.id`, `unique-material-id: duplicate id "${m.id}"`);
    ids.add(m.id);
    if (numbers.has(m.number)) {
      fail(`${p}.number`, `unique-material-number: duplicate number "${m.number}"`);
    }
    numbers.add(m.number);
    if (!groupIds.has(m.group)) fail(`${p}.group`, `ref-group: unknown group "${m.group}"`);
    if (!sourceIds.has(m.sourceId)) {
      fail(`${p}.sourceId`, `ref-source: unknown source "${m.sourceId}"`);
    }
    const elements = new Set<string>();
    let balances = 0;
    m.composition.forEach((c, j) => {
      const cp = `${p}.composition[${j}]`;
      if (elements.has(c.element)) fail(cp, `unique-element: duplicate element "${c.element}"`);
      elements.add(c.element);
      if ('balance' in c) balances++;
      if ('min' in c && 'max' in c && c.min !== undefined && c.max !== undefined && c.min > c.max) {
        fail(cp, `min-le-max: min ${c.min} exceeds max ${c.max}`);
      }
    });
    if (balances > 1) fail(`${p}.composition`, 'single-balance: more than one balance element');
    // Same system and normalized value (as in search, US-002/AK-2) twice on one material (US-009/AK-12).
    const designations = new Set<string>();
    (m.designations ?? []).forEach((d, j) => {
      const key = `${d.system}\u0000${normalizeTerm(d.value)}`;
      if (designations.has(key)) {
        fail(
          `${p}.designations[${j}]`,
          `unique-designation: material "${m.number}" repeats ${d.system} "${d.value}"`,
        );
      }
      designations.add(key);
    });
  });
}

/** Validates untrusted JSON against the v1 contract (ADR-0002); throws CatalogLoadError('format'). */
export function parseCatalog(input: unknown): Catalog {
  const root = obj(input, '$');
  const schemaVersion = str(root, 'schemaVersion', '$');
  if (!/^1\.\d+\.\d+$/.test(schemaVersion)) fail('$.schemaVersion', 'unsupported major version');
  const catalog: Catalog = {
    schemaVersion,
    catalogVersion: str(root, 'catalogVersion', '$'),
    groups: arr(root.groups, '$.groups').map((g, i) => {
      const p = `$.groups[${i}]`;
      const og = obj(g, p);
      const order = og.order;
      if (typeof order !== 'number' || !Number.isInteger(order) || order < 1) {
        fail(`${p}.order`, 'integer >= 1 expected');
      }
      return { id: str(og, 'id', p), order };
    }),
    sources: arr(root.sources, '$.sources').map((s, i) => parseSource(s, `$.sources[${i}]`)),
    materials: arr(root.materials, '$.materials').map((m, i) =>
      parseMaterial(m, `$.materials[${i}]`),
    ),
  };
  checkIntegrity(catalog);
  return catalog;
}
