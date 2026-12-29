import { describe, expect, it } from 'vitest';
import { buildPrecacheManifest } from './precache';

const enc = (s: string) => new TextEncoder().encode(s);
const file = (path: string, content = path) => ({ path, content: enc(content) });

// Deterministic stand-in for the injected digest (FNV-1a, repeated to 16 hex chars); the build uses SHA-256.
const fakeHash = (data: Uint8Array): string => {
  let h = 0x811c9dc5;
  for (const b of data) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0').repeat(2);
};

describe('buildPrecacheManifest (US-005/AK-6, AK-8)', () => {
  const dist = [
    file('index.html', '<html>'),
    file('assets/index-1.js'),
    file('assets/index-1.css'),
    file('manifest.webmanifest'),
    file('icons/icon-192.png'),
    file('_headers'),
    file('sw.js'),
    file('data/catalog.json'),
    file('data/extra/x.json'),
  ];

  it('US-005/AK-6: excludes _headers, sw.js and data/**, maps index.html to ./ and sorts', () => {
    const { files } = buildPrecacheManifest(dist, fakeHash);
    expect(files).toEqual([
      './',
      'assets/index-1.css',
      'assets/index-1.js',
      'icons/icon-192.png',
      'manifest.webmanifest',
    ]);
  });

  it('US-005/AK-4: the injected hash decides the version', () => {
    const seen: number[] = [];
    const { version } = buildPrecacheManifest(
      dist,
      (d) => (seen.push(d.length), 'abcdef0123456789ff'),
    );
    expect(seen).toHaveLength(1);
    expect(version).toBe('abcdef0123456789');
  });

  it('US-005/AK-8: the catalog never ends up in the precache list', () => {
    expect(buildPrecacheManifest(dist, fakeHash).files.some((f) => f.startsWith('data/'))).toBe(
      false,
    );
  });

  it('US-005/AK-4: version is 16 hex chars and independent of input order', () => {
    const a = buildPrecacheManifest(dist, fakeHash);
    const b = buildPrecacheManifest([...dist].reverse(), fakeHash);
    expect(a.version).toMatch(/^[0-9a-f]{16}$/);
    expect(b).toEqual(a);
  });

  it('US-005/AK-4: version changes with content and name of listed files, not with excluded ones', () => {
    const base = buildPrecacheManifest(dist, fakeHash).version;
    const changed = dist.map((f) => (f.path === 'assets/index-1.js' ? file(f.path, 'other') : f));
    expect(buildPrecacheManifest(changed, fakeHash).version).not.toBe(base);
    const renamed = dist.map((f) =>
      f.path === 'assets/index-1.js' ? file('assets/index-2.js') : f,
    );
    expect(buildPrecacheManifest(renamed, fakeHash).version).not.toBe(base);
    const catalogChanged = dist.map((f) =>
      f.path === 'data/catalog.json' ? file(f.path, 'new') : f,
    );
    expect(buildPrecacheManifest(catalogChanged, fakeHash).version).toBe(base);
  });
});

describe('buildPrecacheManifest and the build id (US-023/AK-9)', () => {
  const app = [file('index.html', '<html>'), file('assets/index-1.js')];
  const withId = (commit: string) => [...app, file('build-id.json', commit)];

  it('US-023/AK-9: build-id.json is not precached and does not change the version', () => {
    const a = buildPrecacheManifest(withId('a'.repeat(40)), fakeHash);
    const b = buildPrecacheManifest(withId('b'.repeat(40)), fakeHash);
    expect(a.files).not.toContain('build-id.json');
    expect(b).toEqual(a);
    expect(a).toEqual(buildPrecacheManifest(app, fakeHash));
  });
});
