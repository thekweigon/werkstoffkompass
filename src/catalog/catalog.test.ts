import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import empty from '../test/fixtures/empty.catalog.json';
import missingMaterials from '../test/fixtures/invalid-missing-materials.json';
import unknownMajor from '../test/fixtures/invalid-unknown-major.json';
import small from '../test/fixtures/small.catalog.json';
import { CatalogLoadError, HttpCatalogRepository, parseCatalog } from './index';

function formatError(fn: () => unknown): CatalogLoadError {
  try {
    fn();
  } catch (e) {
    if (e instanceof CatalogLoadError) return e;
    throw e;
  }
  throw new Error('expected CatalogLoadError');
}

function clone<T>(v: T): T {
  return structuredClone(v);
}

describe('parseCatalog', () => {
  it('US-001/AK-1: accepts the small fixture and keeps all materials', () => {
    const catalog = parseCatalog(small);
    expect(catalog.materials).toHaveLength(small.materials.length);
    expect(catalog.groups).toHaveLength(small.groups.length);
  });

  it('US-001/AK-9: accepts a catalog without materials', () => {
    expect(parseCatalog(empty).materials).toEqual([]);
  });

  it('US-001/AK-5: rejects an unknown schema major version as format error', () => {
    expect(formatError(() => parseCatalog(unknownMajor)).kind).toBe('format');
  });

  it('US-001/AK-5: rejects a missing required field as format error', () => {
    expect(formatError(() => parseCatalog(missingMaterials)).kind).toBe('format');
  });

  it('US-001/AK-5: rejects non-object input', () => {
    for (const bad of [null, 'x', 42, [], undefined]) {
      expect(formatError(() => parseCatalog(bad)).kind).toBe('format');
    }
  });

  it('US-001/AK-5: rejects invalid composition forms', () => {
    const base = clone(small);
    const variants: unknown[] = [
      { element: 'Fe' },
      { element: 'Fe', balance: false },
      { element: 'Fe', balance: true, max: 1 },
      { element: 'Fe', value: 1, min: 0 },
      { element: 'Fe', min: 2, max: 1 },
      { element: 'Fe', max: 101 },
      { element: 'Fe', max: 'x' },
    ];
    for (const entry of variants) {
      const c = clone(base);
      c.materials[0]!.composition = [entry] as never;
      expect(formatError(() => parseCatalog(c)).kind).toBe('format');
    }
  });

  it('US-001/AK-5: rejects materials with missing fields or empty composition', () => {
    const noName = clone(small) as Record<string, unknown> & {
      materials: Record<string, unknown>[];
    };
    delete noName.materials[0]!.name;
    expect(formatError(() => parseCatalog(noName)).kind).toBe('format');

    const noComp = clone(small);
    noComp.materials[0]!.composition = [];
    expect(formatError(() => parseCatalog(noComp)).kind).toBe('format');
  });

  it('US-001/AK-5: rejects broken groups and designations', () => {
    const badGroup = clone(small);
    badGroup.groups[0]!.order = 0;
    expect(formatError(() => parseCatalog(badGroup)).kind).toBe('format');

    const badDesignation = clone(small);
    const withDesignations = badDesignation.materials.find((m) => 'designations' in m)!;
    (withDesignations as { designations: unknown }).designations = [{ system: 'AISI' }];
    expect(formatError(() => parseCatalog(badDesignation)).kind).toBe('format');
  });

  it('US-001/AK-1: preserves all five composition forms from the fixture', () => {
    const entries = parseCatalog(small).materials.flatMap((m) => m.composition);
    expect(entries.some((e) => 'balance' in e)).toBe(true);
    expect(entries.some((e) => 'value' in e)).toBe(true);
    expect(entries.some((e) => 'min' in e && 'max' in e)).toBe(true);
    expect(entries.some((e) => 'min' in e && !('max' in e))).toBe(true);
    expect(entries.some((e) => 'max' in e && !('min' in e))).toBe(true);
  });
});

// US-015: fixtures are discovered by name pattern (no hard-coded list), see docs/plan/US-015.md.
const fixtures = import.meta.glob('../test/fixtures/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, unknown>;
const byPattern = (re: RegExp) =>
  Object.entries(fixtures).filter(([path]) => re.test(path.split('/').pop()!));

type Mat = {
  id: string;
  number: string;
  group: string;
  sourceId: string;
  composition: Record<string, unknown>[];
  designations?: { system: string; value: string }[];
};
type Cat = { groups: { id: string; order: number }[]; materials: Mat[] } & Record<string, unknown>;

function mutated(fn: (c: Cat) => void): Cat {
  const c = clone(small) as unknown as Cat;
  fn(c);
  return c;
}

function message(c: unknown): string {
  const error = formatError(() => parseCatalog(c));
  expect(error.kind).toBe('format');
  return error.message;
}

describe('parseCatalog integrity rules (US-015)', () => {
  it('US-015/AK-1: accepts the demo catalog and all valid *.catalog.json fixtures (also empty)', () => {
    const valid = byPattern(/\.catalog\.json$/);
    expect(valid.length).toBeGreaterThan(0);
    for (const [, data] of valid) expect(() => parseCatalog(data)).not.toThrow();
    const demo = import.meta.glob('../../public/data/catalog.json', {
      eager: true,
      import: 'default',
    });
    for (const data of Object.values(demo)) expect(() => parseCatalog(data)).not.toThrow();
  });

  it('US-015/AK-2: rejects a group reference without a group, naming the material path', () => {
    const msg = message(mutated((c) => (c.materials[1]!.group = 'no-such-group')));
    expect(msg).toContain('$.materials[1]');
    expect(msg).toContain('ref-group');
    expect(msg).toContain('no-such-group');
  });

  it('US-015/AK-3: rejects a sourceId without a source', () => {
    const msg = message(mutated((c) => (c.materials[0]!.sourceId = 'no-such-source')));
    expect(msg).toContain('ref-source');
    expect(msg).toContain('$.materials[0]');
  });

  it('US-015/AK-4: rejects duplicate material id and number, naming the value', () => {
    const idMsg = message(mutated((c) => (c.materials[1]!.id = c.materials[0]!.id)));
    expect(idMsg).toContain('unique-material-id');
    expect(idMsg).toContain('$.materials[1]');
    expect(idMsg).toContain(small.materials[0]!.id);
    const numMsg = message(mutated((c) => (c.materials[1]!.number = c.materials[0]!.number)));
    expect(numMsg).toContain('unique-material-number');
    expect(numMsg).toContain('$.materials[1]');
    expect(numMsg).toContain(small.materials[0]!.number);
  });

  it('US-015/AK-5: rejects duplicate element, min > max and two balance entries', () => {
    const dup = message(
      mutated((c) => c.materials[0]!.composition.push({ ...c.materials[0]!.composition[0]! })),
    );
    expect(dup).toContain('unique-element');
    const range = message(
      mutated((c) => c.materials[0]!.composition.push({ element: 'Zz', min: 5, max: 1 })),
    );
    expect(range).toContain('min-le-max');
    const balance = message(
      mutated((c) => {
        const comp = c.materials[0]!.composition;
        comp.push({ element: 'Zy', balance: true }, { element: 'Zz', balance: true });
      }),
    );
    expect(balance).toContain('single-balance');
  });

  it('US-015/AK-6: rejects duplicate group id and order', () => {
    const id = message(mutated((c) => (c.groups[1]!.id = c.groups[0]!.id)));
    expect(id).toContain('unique-group-id');
    const order = message(mutated((c) => (c.groups[1]!.order = c.groups[0]!.order)));
    expect(order).toContain('unique-group-order');
  });

  it('US-009/AK-12: rejects the same system and designation twice on one material, naming material and system', () => {
    const m = small.materials.find((x) => (x.designations?.length ?? 0) > 0)!;
    const index = small.materials.indexOf(m);
    const d = m.designations![0]!;
    for (const value of [d.value, ` ${d.value.toLowerCase()} `, d.value.split('').join('-')]) {
      const msg = message(
        mutated((c) => c.materials[index]!.designations!.push({ system: d.system, value })),
      );
      expect(msg).toContain('unique-designation');
      expect(msg).toContain(`$.materials[${index}]`);
      expect(msg).toContain(m.number);
      expect(msg).toContain(d.system);
    }
  });

  it('US-009/AK-12: accepts the same value in another system and different values in one system', () => {
    const m = small.materials.find((x) => (x.designations?.length ?? 0) > 0)!;
    const index = small.materials.indexOf(m);
    const d = m.designations![0]!;
    expect(() =>
      parseCatalog(
        mutated((c) => {
          c.materials[index]!.designations!.push({ system: 'UNS', value: d.value });
          c.materials[index]!.designations!.push({ system: d.system, value: `${d.value}L` });
        }),
      ),
    ).not.toThrow();
  });

  it('US-009/AK-12: an unknown system is a delivery rule (stage 26), not a runtime error', () => {
    expect(() =>
      parseCatalog(
        mutated((c) => (c.materials[0]!.designations = [{ system: 'XYZ', value: '1' }])),
      ),
    ).not.toThrow();
  });

  it('US-015/AK-8: accepts a minor version with additional fields on every level', () => {
    const c = mutated((x) => {
      x.schemaVersion = '1.9.0';
      x.futureRoot = { a: 1 };
      (x.materials[0] as Record<string, unknown>).futureMaterial = true;
      x.materials[0]!.composition[0]!.futureEntry = 'x';
    });
    expect(() => parseCatalog(c)).not.toThrow();
    for (const [, data] of byPattern(/^future-minor\.json$/)) {
      expect(() => parseCatalog(data)).not.toThrow();
    }
  });

  it('US-015/AK-8: rejects another major version', () => {
    expect(formatError(() => parseCatalog(mutated((c) => (c.schemaVersion = '2.0.0')))).kind).toBe(
      'format',
    );
  });

  it('US-015/AK-9: every invalid-*.json fixture is rejected with a format error', () => {
    const invalid = byPattern(/^invalid-.*\.json$/);
    expect(invalid.length).toBeGreaterThan(0);
    for (const [path, data] of invalid) {
      expect(formatError(() => parseCatalog(data)).kind, path).toBe('format');
    }
  });

  it('US-015/AK-9: every invalid-rule-<id>.json fixture is rejected naming its rule id', () => {
    for (const [path, data] of byPattern(/^invalid-rule-.*\.json$/)) {
      const id = /invalid-rule-(.+)\.json$/.exec(path)![1]!;
      expect(message(data), path).toContain(id);
    }
  });

  it('US-015/AK-9: delivery-invalid-*.json fixtures are accepted at runtime (delivery rules only)', () => {
    for (const [path, data] of byPattern(/^delivery-invalid-.*\.json$/)) {
      expect(() => parseCatalog(data), path).not.toThrow();
    }
  });
});

function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), init);
}

describe('HttpCatalogRepository', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('US-001/AK-1: loads and parses the catalog from the given URL', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(small));
    vi.stubGlobal('fetch', fetchMock);
    const catalog = await new HttpCatalogRepository('/x/catalog').load();
    expect(catalog.materials).toHaveLength(small.materials.length);
    expect(fetchMock.mock.calls[0]![0]).toBe('/x/catalog');
  });

  it('US-001/AK-5: network failure becomes kind "network"', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(new HttpCatalogRepository('/c').load()).rejects.toMatchObject({
      name: 'CatalogLoadError',
      kind: 'network',
    });
  });

  it('US-001/AK-5: HTTP status other than 2xx becomes kind "http"', async () => {
    for (const status of [404, 500, 503]) {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('x', { status })));
      await expect(new HttpCatalogRepository('/c').load()).rejects.toMatchObject({ kind: 'http' });
    }
  });

  it('US-001/AK-5: invalid JSON and invalid content become kind "format"', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>')));
    await expect(new HttpCatalogRepository('/c').load()).rejects.toMatchObject({ kind: 'format' });

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(unknownMajor)));
    await expect(new HttpCatalogRepository('/c').load()).rejects.toMatchObject({ kind: 'format' });

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(missingMaterials)));
    await expect(new HttpCatalogRepository('/c').load()).rejects.toMatchObject({ kind: 'format' });
  });

  it('NFR-10: a request that never answers fails with "timeout" within the default limit (<= 10 s)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () =>
              reject(new DOMException('aborted', 'AbortError')),
            );
          }),
      ),
    );
    const result = new HttpCatalogRepository('/c').load().then(
      () => 'resolved',
      (e: CatalogLoadError) => e,
    );
    await vi.advanceTimersByTimeAsync(10_000);
    const outcome = await result;
    expect(outcome).toBeInstanceOf(CatalogLoadError);
    expect((outcome as CatalogLoadError).kind).toBe('timeout');
  });

  it('NFR-10: the timeout is configurable and does not fire early', async () => {
    let settled = false;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () =>
              reject(new DOMException('x', 'AbortError')),
            );
          }),
      ),
    );
    const result = new HttpCatalogRepository('/c', 500).load().catch((e: CatalogLoadError) => {
      settled = true;
      return e;
    });
    await vi.advanceTimersByTimeAsync(499);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await result).toMatchObject({ kind: 'timeout' });
  });

  it('US-001/AK-5: a caller abort is passed through and is not reported as load error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () =>
              reject(new DOMException('x', 'AbortError')),
            );
          }),
      ),
    );
    const controller = new AbortController();
    const result = new HttpCatalogRepository('/c').load(controller.signal);
    controller.abort();
    await expect(result).rejects.not.toBeInstanceOf(CatalogLoadError);
  });

  it('US-001/AK-1: uses the default URL when none is given', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(empty));
    vi.stubGlobal('fetch', fetchMock);
    await new HttpCatalogRepository().load();
    expect(typeof fetchMock.mock.calls[0]![0]).toBe('string');
    expect((fetchMock.mock.calls[0]![0] as string).length).toBeGreaterThan(0);
  });
});
