import { afterEach, describe, expect, it, vi } from 'vitest';
import invalidRuleRefGroup from '../test/fixtures/invalid-rule-ref-group.json';
import unknownMajor from '../test/fixtures/invalid-unknown-major.json';
import small from '../test/fixtures/small.catalog.json';
import { CatalogLoadError } from './errors';
import { HttpCatalogRepository } from './httpCatalogRepository';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('HttpCatalogRepository.fetchCatalog', () => {
  it('US-006/AK-9: returns the parsed catalog together with the exact response text', async () => {
    const text = JSON.stringify(small, null, 3);
    const fetchMock = vi.fn().mockResolvedValue(new Response(text));
    vi.stubGlobal('fetch', fetchMock);
    const fetched = await new HttpCatalogRepository('/c').fetchCatalog();
    expect(fetched.text).toBe(text);
    expect(fetched.catalog.materials).toHaveLength(small.materials.length);
  });

  it('US-006/AK-7: asks the network for a fresh answer (no-cache)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(small)));
    vi.stubGlobal('fetch', fetchMock);
    await new HttpCatalogRepository('/c').fetchCatalog();
    expect((fetchMock.mock.calls[0]![1] as RequestInit).cache).toBe('no-cache');
  });

  it('US-020/AK-1: loads with redirect "manual" and classifies an opaque redirect as "auth"', async () => {
    const redirect = Object.defineProperty(new Response(null), 'type', { value: 'opaqueredirect' });
    const fetchMock = vi.fn().mockResolvedValue(redirect);
    vi.stubGlobal('fetch', fetchMock);
    await expect(new HttpCatalogRepository('/c').fetchCatalog()).rejects.toMatchObject({
      kind: 'auth',
    });
    expect((fetchMock.mock.calls[0]![1] as RequestInit).redirect).toBe('manual');
  });

  it('US-020/AK-2: 401, 403 and an HTML answer are "auth"; 404/500 stay "http", invalid JSON stays "format"', async () => {
    const answers: Array<[() => Response, string]> = [
      [() => new Response('x', { status: 401 }), 'auth'],
      [() => new Response('x', { status: 403 }), 'auth'],
      [() => new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }), 'auth'],
      [
        () =>
          new Response('<html></html>', {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          }),
        'auth',
      ],
      [() => new Response('x', { status: 404 }), 'http'],
      [() => new Response('x', { status: 500 }), 'http'],
      [
        () => new Response('{not json', { headers: { 'Content-Type': 'application/json' } }),
        'format',
      ],
    ];
    for (const [make, kind] of answers) {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(make()));
      await expect(new HttpCatalogRepository('/c').fetchCatalog()).rejects.toMatchObject({ kind });
    }
  });

  it('US-020/AK-7: a connection failure and a timeout stay "network" and "timeout", never "auth"', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Load failed')));
    await expect(new HttpCatalogRepository('/c').fetchCatalog()).rejects.toMatchObject({
      kind: 'network',
    });
    vi.useFakeTimers();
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
    const result = expect(new HttpCatalogRepository('/c', 50).fetchCatalog()).rejects.toMatchObject(
      {
        kind: 'timeout',
      },
    );
    await vi.advanceTimersByTimeAsync(60);
    await result;
  });

  it('US-006/AK-8: HTTP errors and a network failure are classified', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('x', { status: 500 })));
    await expect(new HttpCatalogRepository('/c').fetchCatalog()).rejects.toMatchObject({
      kind: 'http',
    });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(new HttpCatalogRepository('/c').fetchCatalog()).rejects.toMatchObject({
      kind: 'network',
    });
  });

  it('US-008/AK-6: a body cut off midway (response received) stays "network" but is marked incomplete, never a partial catalog', async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"schemaVersion":'));
        controller.error(new TypeError('network connection lost'));
      },
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body)));
    await expect(new HttpCatalogRepository('/c').fetchCatalog()).rejects.toMatchObject({
      kind: 'network',
      incomplete: true,
    });
  });

  it('US-008/AK-6: no response at all (network failure before the headers) stays "network"', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Load failed')));
    await expect(new HttpCatalogRepository('/c').fetchCatalog()).rejects.toMatchObject({
      kind: 'network',
    });
  });

  it('US-006/AK-8: a body that stops arriving ends in "timeout" within the limit', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init: RequestInit) => {
        const body = new ReadableStream<Uint8Array>({
          start(controller) {
            init.signal?.addEventListener('abort', () =>
              controller.error(new DOMException('aborted', 'AbortError')),
            );
          },
        });
        return Promise.resolve(new Response(body));
      }),
    );
    const result = new HttpCatalogRepository('/c', 300).fetchCatalog().then(
      () => 'resolved',
      (e: CatalogLoadError) => e,
    );
    await vi.advanceTimersByTimeAsync(300);
    expect(await result).toMatchObject({ kind: 'timeout' });
  });

  it('US-006/AK-8 US-015/AK-7: non-JSON, an unknown major version and an integrity violation are "format"', async () => {
    for (const body of ['{', JSON.stringify(unknownMajor), JSON.stringify(invalidRuleRefGroup)]) {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body)));
      await expect(new HttpCatalogRepository('/c').fetchCatalog()).rejects.toMatchObject({
        kind: 'format',
      });
    }
  });
});
