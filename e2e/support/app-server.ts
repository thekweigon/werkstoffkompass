import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { Socket } from 'node:net';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { test as base } from '@playwright/test';

// Controllable test server for offline E2E (ADR-0006 "Aenderung Release 2", ADR-0009).
// Serves dist/ with the headers from dist/_headers, can drop every connection ("network down"),
// replaces the catalog response, serves sw.js with a changed app version and counts requests per path.
// Node only, no dependency. Used instead of the browser's own offline switch and request interception,
// which do not work with service workers in WebKit (guard G15).

export type NetworkMode = 'up' | 'down';
export type AccessMode = 'off' | 'on';
export type CatalogMode =
  'dist' | { body: string; contentType?: string } | { status: number } | 'hang' | 'abort-midway';

export interface AppServer {
  /** http://localhost:<own port>/ */
  readonly url: string;
  /** down: destroy every open connection and every new one at once. */
  setNetwork(mode: NetworkMode): void;
  setCatalog(mode: CatalogMode): void;
  /** Serves dist/sw.js with every occurrence of the version replaced (null = original). */
  setSwVariant(tag: string | null): void;
  /** Version marker of the sw.js currently served. */
  swVersion(): string;
  /** Number of requests seen for a path (query ignored), e.g. '/data/catalog.json'. */
  requests(path: string): number;
  /** Arrival times (ms since epoch, same clock as the test) of requests for a path. */
  requestTimes(path: string): number[];
  /**
   * US-020: on = every request to localhost without a valid session cookie gets 302 to the
   * foreign-origin login page (default off). setCatalog takes effect only behind the access protection.
   */
  setAccess(mode: AccessMode): void;
  /** US-020: invalidates all issued session cookies (session expired). */
  expireSessions(): void;
  /** US-020: foreign origin of the simulated login page, e.g. http://127.0.0.1:<port> */
  readonly accessOrigin: string;
  /** US-020: number of completed simulated logins (callback calls that set a cookie). */
  accessLogins(): number;
  close(): Promise<void>;
}

const CATALOG_PATH = '/data/catalog.json';
const SW_PATH = '/sw.js';
// US-020: simulated access protection (login page on a foreign origin, callback on the app origin).
const ACCESS_COOKIE = 'wk_test_access';
const LOGIN_PATH = '/__access/login';
const CALLBACK_PATH = '/cdn-cgi/access/authorized';
// Appended to dist/sw.js by the build plugin (vite.config.ts); the same value is the cache version inside the worker.
const VERSION_MARKER = /\/\/# wk-sw-version=([0-9a-f]{16})/;
const COMPRESSIBLE = /^(text\/|application\/(json|manifest\+json)|image\/svg\+xml)/;
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

interface HeaderRule {
  pattern: string;
  headers: [string, string][];
}

/** Parses the Cloudflare Pages `_headers` format: unindented path line, indented `Name: value` lines. */
export function parseHeaders(text: string): HeaderRule[] {
  const rules: HeaderRule[] = [];
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    if (/^\s/.test(raw)) {
      const i = raw.indexOf(':');
      const rule = rules[rules.length - 1];
      if (i > 0 && rule) rule.headers.push([raw.slice(0, i).trim(), raw.slice(i + 1).trim()]);
    } else {
      rules.push({ pattern: raw.trim(), headers: [] });
    }
  }
  return rules;
}

function matches(pattern: string, pathname: string): boolean {
  return pattern.endsWith('*') ? pathname.startsWith(pattern.slice(0, -1)) : pattern === pathname;
}

/** All matching rules; equal header names are joined like Cloudflare does. */
export function headersFor(rules: HeaderRule[], pathname: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rule of rules) {
    if (!matches(rule.pattern, pathname)) continue;
    for (const [name, value] of rule.headers) {
      out[name] = name in out ? `${out[name]}, ${value}` : value;
    }
  }
  return out;
}

/**
 * Headers of dist/_headers that the test server does not send.
 * Cross-Origin-Opener-Policy: same-origin makes WebKit swap the web process on navigation; in the
 * Playwright WebKit build a navigation then hangs without any answer to the page in about 1 to 3 % of
 * the starts under load (server had answered completely; measured 33 of 1200 with the header,
 * 0 of 300 without it, also 0 of 600 against `vite preview`, which does not serve _headers either).
 * The header has no effect on the behaviour under test (offline, update); its content stays checked
 * in stage 40 and by the unit test of headersFor.
 */
const OMITTED_HEADERS = ['Cross-Origin-Opener-Policy'];

export async function startAppServer(options: { distDir?: string } = {}): Promise<AppServer> {
  const distDir = resolve(options.distDir ?? join(process.cwd(), 'dist'));
  if (!existsSync(join(distDir, 'index.html'))) {
    throw new Error(`app-server: no build in ${distDir}`);
  }
  const headerFile = join(distDir, '_headers');
  const rules = existsSync(headerFile) ? parseHeaders(readFileSync(headerFile, 'utf8')) : [];

  let network: NetworkMode = 'up';
  let catalog: CatalogMode = 'dist';
  let swTag: string | null = null;
  let access: AccessMode = 'off';
  let logins = 0;
  const sessions = new Set<string>();
  let accessOrigin = '';
  let appOrigin = '';
  const counts = new Map<string, number>();
  const times = new Map<string, number[]>();
  const sockets = new Set<Socket>();

  const swSource = () => readFileSync(join(distDir, 'sw.js'), 'utf8');
  const originalVersion = () => {
    const m = VERSION_MARKER.exec(swSource());
    if (!m) throw new Error('app-server: version marker not found in dist/sw.js');
    return m[1]!;
  };
  const currentVersion = () =>
    swTag === null
      ? originalVersion()
      : createHash('sha256').update(swTag).digest('hex').slice(0, 16);

  const headersOf = (pathname: string) => {
    const out = headersFor(rules, pathname);
    for (const name of OMITTED_HEADERS) delete out[name];
    return out;
  };

  /** gzip like Cloudflare Pages and `vite preview` when the client accepts it (text, js, json, css, svg, webmanifest). */
  function send(
    res: ServerResponse,
    status: number,
    pathname: string,
    body: Buffer | string,
    type: string,
    acceptEncoding = '',
  ) {
    let buf = typeof body === 'string' ? Buffer.from(body) : body;
    const extra: Record<string, string> = {};
    if (/\bgzip\b/.test(acceptEncoding) && COMPRESSIBLE.test(type)) {
      buf = gzipSync(buf);
      extra['Content-Encoding'] = 'gzip';
      extra['Vary'] = 'Accept-Encoding';
    }
    res.writeHead(status, {
      ...headersOf(pathname),
      ...extra,
      'Content-Type': type,
      'Content-Length': buf.length,
    });
    res.end(buf);
  }

  const redirect = (res: ServerResponse, location: string) => {
    res.writeHead(302, { Location: location, 'Content-Length': 0 });
    res.end();
  };

  /** US-020: only relative paths ("/..." but not "//...", no backslash, no control characters) are valid redirect targets. */
  const safeTarget = (value: string | null) =>
    // eslint-disable-next-line no-control-regex -- rejecting control characters is the point
    value !== null && /^\/(?![/\\])/.test(value) && !/[\u0000-\u001f\u007f]/.test(value)
      ? value
      : null;

  function hasSession(req: IncomingMessage): boolean {
    for (const part of String(req.headers.cookie ?? '').split(';')) {
      const [name, ...rest] = part.trim().split('=');
      if (name === ACCESS_COOKIE && sessions.has(rest.join('='))) return true;
    }
    return false;
  }

  /** US-020: handles the foreign-origin login page and the callback; returns true when answered. */
  function handleAccess(req: IncomingMessage, res: ServerResponse, url: URL): boolean {
    const host = String(req.headers.host ?? '').split(':')[0];
    if (host === '127.0.0.1') {
      if (url.pathname !== LOGIN_PATH) {
        send(res, 404, url.pathname, 'not found', 'text/plain');
        return true;
      }
      const target = safeTarget(url.searchParams.get('redirect_url'));
      if (target === null) {
        send(res, 400, url.pathname, 'bad redirect_url', 'text/plain');
        return true;
      }
      const link = `${appOrigin}${CALLBACK_PATH}?redirect_url=${encodeURIComponent(target)}`;
      const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Test access login</title></head><body><a href="${link.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">Test login</a></body></html>`;
      res.writeHead(200, {
        'Content-Type': TYPES['.html']!,
        'Content-Length': Buffer.byteLength(html),
        'Cache-Control': 'no-store',
      });
      res.end(html);
      return true;
    }
    if (url.pathname === CALLBACK_PATH) {
      const target = safeTarget(url.searchParams.get('redirect_url'));
      if (target === null) {
        send(res, 400, url.pathname, 'bad redirect_url', 'text/plain');
        return true;
      }
      const token = createHash('sha256')
        .update(`${Date.now()}-${Math.random()}-${logins}`)
        .digest('hex')
        .slice(0, 32);
      sessions.add(token);
      logins++;
      res.writeHead(302, {
        Location: target,
        'Set-Cookie': `${ACCESS_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax`,
        'Content-Length': 0,
      });
      res.end();
      return true;
    }
    if (access === 'on' && !hasSession(req)) {
      redirect(
        res,
        `${accessOrigin}${LOGIN_PATH}?redirect_url=${encodeURIComponent(url.pathname + url.search)}`,
      );
      return true;
    }
    return false;
  }

  function handle(req: IncomingMessage, res: ServerResponse) {
    const parsed = new URL(req.url ?? '/', 'http://x');
    const rawPath = parsed.pathname;
    let pathname: string;
    try {
      pathname = decodeURIComponent(rawPath);
    } catch {
      return send(res, 400, rawPath, 'bad request', 'text/plain');
    }
    const enc = String(req.headers['accept-encoding'] ?? '');
    const protectedAnswer = handleAccess(req, res, parsed);
    counts.set(pathname, (counts.get(pathname) ?? 0) + 1);
    times.set(pathname, [...(times.get(pathname) ?? []), Date.now()]);
    if (protectedAnswer) return;

    if (pathname === CATALOG_PATH && req.method === 'GET' && catalog !== 'dist') {
      if (catalog === 'hang') return; // never answered; the connection ends with the server
      if (catalog === 'abort-midway') {
        const full = readFileSync(join(distDir, 'data', 'catalog.json'));
        res.writeHead(200, {
          ...headersOf(pathname),
          'Content-Type': TYPES['.json']!,
          'Content-Length': full.length,
        });
        res.write(full.subarray(0, Math.floor(full.length / 2)));
        setTimeout(() => res.destroy(), 20);
        return;
      }
      if ('body' in catalog) {
        return send(res, 200, pathname, catalog.body, catalog.contentType ?? TYPES['.json']!, enc);
      }
      return send(res, catalog.status, pathname, 'error', 'text/plain', enc);
    }

    if (pathname === SW_PATH && swTag !== null) {
      const src = swSource().replaceAll(originalVersion(), currentVersion());
      return send(res, 200, pathname, src, TYPES['.js']!, enc);
    }

    const rel = pathname === '/' ? 'index.html' : normalize(pathname).replace(/^[/\\]+/, '');
    const file = resolve(distDir, rel);
    if (!file.startsWith(distDir + sep) || !existsSync(file) || !statSync(file).isFile()) {
      return send(res, 404, pathname, 'not found', 'text/plain');
    }
    send(
      res,
      200,
      pathname,
      readFileSync(file),
      TYPES[extname(file)] ?? 'application/octet-stream',
      enc,
    );
  }

  const server = createServer(handle);
  server.on('connection', (socket) => {
    if (network === 'down') return void socket.destroy();
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
  });
  await new Promise<void>((ok) => server.listen(0, ok));
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('app-server: no port');
  // "localhost" is a secure context, so service workers work without TLS.
  const url = `http://localhost:${address.port}/`;
  // US-020: 127.0.0.1 is a foreign origin relative to localhost, served by the same server.
  appOrigin = `http://localhost:${address.port}`;
  accessOrigin = `http://127.0.0.1:${address.port}`;

  return {
    url,
    setNetwork(mode) {
      network = mode;
      if (mode === 'down') for (const s of [...sockets]) s.destroy();
    },
    setCatalog(mode) {
      catalog = mode;
    },
    setSwVariant(tag) {
      swTag = tag;
    },
    swVersion: currentVersion,
    setAccess(mode) {
      access = mode;
    },
    expireSessions() {
      sessions.clear();
    },
    accessOrigin,
    accessLogins: () => logins,
    requests: (path) => counts.get(path) ?? 0,
    requestTimes: (path) => [...(times.get(path) ?? [])],
    close() {
      for (const s of sockets) s.destroy();
      return new Promise<void>((ok) => server.close(() => ok()));
    },
  };
}

/** Fixture: one server per test (own port, closed afterwards); baseURL points at it. */
export const test = base.extend<{ appServer: AppServer }>({
  // eslint-disable-next-line no-empty-pattern
  appServer: async ({}, provide) => {
    const server = await startAppServer();
    try {
      await provide(server);
    } finally {
      await server.close();
    }
  },
  baseURL: async ({ appServer }, provide) => {
    await provide(appServer.url);
  },
});
export { expect } from '@playwright/test';
