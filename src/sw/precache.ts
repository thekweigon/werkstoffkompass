// Precache manifest for the service worker (ADR-0009). Pure: used by the build plugin and unit tests.
// Must stay self-contained (guard G12); no node imports. The hash function is injected by the build plugin.

export interface PrecacheManifest {
  version: string;
  files: string[];
}

/** Returns a lowercase hex digest (the build plugin passes SHA-256 from node:crypto). */
export type HashFn = (data: Uint8Array) => string;

export interface DistFile {
  path: string;
  content: Uint8Array;
}

// build-id.json differs per commit; precaching it would announce an update without any app change (ADR-0013).
function isExcluded(path: string): boolean {
  return (
    path === '_headers' || path === 'sw.js' || path === 'build-id.json' || path.startsWith('data/')
  );
}

/**
 * Files to precache (relative to the scope; `./` is index.html) and a version that changes
 * exactly when a listed file's name or content changes.
 */
export function buildPrecacheManifest(
  distFiles: readonly DistFile[],
  hash: HashFn,
): PrecacheManifest {
  const encoder = new TextEncoder();
  const listed = distFiles
    .filter((f) => !isExcluded(f.path))
    .map((f) => ({ path: f.path === 'index.html' ? './' : f.path, content: f.content }))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const parts: Uint8Array[] = [];
  for (const f of listed) {
    parts.push(encoder.encode(`${f.path}\n${f.content.length}\n`), f.content);
  }
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let pos = 0;
  for (const p of parts) {
    all.set(p, pos);
    pos += p.length;
  }
  return { version: hash(all).slice(0, 16), files: listed.map((f) => f.path) };
}
