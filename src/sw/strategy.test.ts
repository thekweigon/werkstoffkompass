import { describe, expect, it, vi } from 'vitest';
import {
  CACHE_PREFIX,
  LOGIN_NAVIGATION_TIMEOUT_MS,
  LOGIN_PARAM,
  cacheName,
  classify,
  staleCaches,
  withTimeout,
} from './strategy';

const scope = 'https://app.example/kompass/';
const files = ['./', 'assets/index-abc.js', 'manifest.webmanifest'];
const get = (url: string, mode = 'no-cors') => ({ url, method: 'GET', mode });

describe('staleCaches (US-005/AK-4)', () => {
  it('US-005/AK-4: lists only own caches of other versions', () => {
    const existing = [
      cacheName('old1'),
      cacheName('new'),
      cacheName('old2'),
      'other-cache',
      'wk-catalog',
    ];
    expect(staleCaches(existing, 'new')).toEqual([cacheName('old1'), cacheName('old2')]);
    expect(cacheName('x').startsWith(CACHE_PREFIX)).toBe(true);
  });

  it('US-005/AK-4: nothing to remove when only the current cache exists', () => {
    expect(staleCaches([cacheName('v')], 'v')).toEqual([]);
    expect(staleCaches([], 'v')).toEqual([]);
  });
});

describe('classify (US-005/AK-1, AK-2, AK-8)', () => {
  it('US-005/AK-1: navigation inside the scope is answered with the shell', () => {
    expect(classify(get('https://app.example/kompass/', 'navigate'), scope, files)).toBe('shell');
  });

  it('US-005/AK-2: hash and query do not matter for deep links', () => {
    expect(
      classify(get('https://app.example/kompass/?x=1#/material/abc', 'navigate'), scope, files),
    ).toBe('shell');
  });

  it('US-005/AK-1: listed files are precached, ignoring the query', () => {
    expect(classify(get('https://app.example/kompass/assets/index-abc.js'), scope, files)).toBe(
      'precached',
    );
    expect(
      classify(get('https://app.example/kompass/manifest.webmanifest?v=2'), scope, files),
    ).toBe('precached');
  });

  it('US-005/AK-8: non-GET requests are not intercepted', () => {
    expect(
      classify(
        { url: 'https://app.example/kompass/', method: 'POST', mode: 'navigate' },
        scope,
        files,
      ),
    ).toBe('passthrough');
    expect(
      classify(
        { url: 'https://app.example/kompass/assets/index-abc.js', method: 'HEAD', mode: 'cors' },
        scope,
        files,
      ),
    ).toBe('passthrough');
  });

  it('US-005/AK-8: foreign origins are not intercepted, not even navigations', () => {
    expect(classify(get('https://evil.example/kompass/assets/index-abc.js'), scope, files)).toBe(
      'passthrough',
    );
    expect(classify(get('https://evil.example/kompass/', 'navigate'), scope, files)).toBe(
      'passthrough',
    );
  });

  it('US-005/AK-8: the catalog and unlisted paths are not intercepted', () => {
    expect(
      classify(get('https://app.example/kompass/data/catalog.json', 'cors'), scope, files),
    ).toBe('passthrough');
    expect(classify(get('https://app.example/kompass/unknown.js'), scope, files)).toBe(
      'passthrough',
    );
  });

  it('US-005/AK-8: navigations to data/** and sw.js are not answered with the shell', () => {
    expect(
      classify(get('https://app.example/kompass/data/catalog.json', 'navigate'), scope, files),
    ).toBe('passthrough');
    expect(classify(get('https://app.example/kompass/sw.js?x=1', 'navigate'), scope, files)).toBe(
      'passthrough',
    );
    expect(classify(get('https://app.example/kompass/sw.js'), scope, files)).toBe('passthrough');
  });

  it('US-023/AK-6: a direct navigation to build-id.json reaches the network, not the shell', () => {
    for (const url of ['build-id.json', 'build-id.json?x=1#/y']) {
      expect(classify(get(`${scope}${url}`, 'navigate'), scope, files)).toBe('passthrough');
    }
  });

  it('US-023/AK-6: a fetch of build-id.json is passthrough, even if it were listed', () => {
    for (const mode of ['cors', 'no-cors', 'same-origin']) {
      const request = get(`${scope}build-id.json`, mode);
      expect(classify(request, scope, files)).toBe('passthrough');
      expect(classify(request, scope, [...files, 'build-id.json'])).toBe('passthrough');
    }
  });

  it('US-005/AK-8: requests outside the scope are not intercepted', () => {
    expect(classify(get('https://app.example/other/', 'navigate'), scope, files)).toBe(
      'passthrough',
    );
  });

  it('US-005/AK-8: invalid URLs are not intercepted', () => {
    expect(classify(get('not a url'), scope, files)).toBe('passthrough');
  });
});

describe('classify login navigation (US-020/AK-5)', () => {
  const login = `https://app.example/kompass/?${LOGIN_PARAM}`;

  it('US-020/AK-5: the way back from the login (cdn-cgi/…) is never answered from the cache', () => {
    const back =
      'https://app.example/kompass/cdn-cgi/access/authorized?redirect_url=%2Fkompass%2F%3Flogin';
    expect(classify(get(back, 'navigate'), scope, files)).toBe('passthrough');
    expect(classify(get(back), scope, files)).toBe('passthrough');
    expect(classify(get('https://app.example/kompass/cdn-cgi', 'navigate'), scope, files)).toBe(
      'passthrough',
    );
    // counter-checks: scope root without login and other paths stay on the shell
    expect(classify(get('https://app.example/kompass/', 'navigate'), scope, files)).toBe('shell');
    expect(classify(get('https://app.example/kompass/x/cdn-cgi/y', 'navigate'), scope, files)).toBe(
      'shell',
    );
    expect(classify(get('https://app.example/kompass/cdn-cgix', 'navigate'), scope, files)).toBe(
      'shell',
    );
  });

  it('US-020/AK-5: navigation to the scope root with the login parameter is network-first', () => {
    expect(classify(get(login, 'navigate'), scope, files)).toBe('login');
    expect(classify(get(`${login}=1#/x`, 'navigate'), scope, files)).toBe('login');
  });

  it('US-020/AK-5: other requests keep their previous handling', () => {
    expect(classify(get('https://app.example/kompass/', 'navigate'), scope, files)).toBe('shell');
    expect(classify(get('https://app.example/kompass/?other=1', 'navigate'), scope, files)).toBe(
      'shell',
    );
    expect(classify(get('https://app.example/kompass/x?login', 'navigate'), scope, files)).toBe(
      'shell',
    );
    expect(classify(get(login), scope, files)).toBe('precached');
    expect(classify(get('https://other.example/kompass/?login', 'navigate'), scope, files)).toBe(
      'passthrough',
    );
    expect(classify({ ...get(login, 'navigate'), method: 'POST' }, scope, files)).toBe(
      'passthrough',
    );
  });
});

describe('withTimeout (US-020/AK-9)', () => {
  it('US-020/AK-9: rejects when the network does not answer in time', async () => {
    vi.useFakeTimers();
    try {
      const result = withTimeout(new Promise<string>(() => undefined), LOGIN_NAVIGATION_TIMEOUT_MS);
      const settled = expect(result).rejects.toThrow('timeout');
      await vi.advanceTimersByTimeAsync(LOGIN_NAVIGATION_TIMEOUT_MS);
      await settled;
    } finally {
      vi.useRealTimers();
    }
  });

  it('US-020/AK-5: passes through a timely answer and a failure', async () => {
    await expect(withTimeout(Promise.resolve('ok'), 50)).resolves.toBe('ok');
    await expect(withTimeout(Promise.reject(new Error('net')), 50)).rejects.toThrow('net');
  });
});
