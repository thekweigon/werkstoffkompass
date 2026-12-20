// Service worker: wiring only (ADR-0009). Decisions live in strategy.ts; verified by E2E.
import {
  LOGIN_NAVIGATION_TIMEOUT_MS,
  cacheName,
  classify,
  staleCaches,
  withTimeout,
} from './strategy';

interface Manifest {
  version: string;
  files: string[];
}

// Replaced at build time (vite.config.ts, `define`) by the precache manifest.
declare const __WK_PRECACHE__: Manifest;

const sw = self as unknown as ServiceWorkerGlobalScope;
const manifest: Manifest = __WK_PRECACHE__;
const scope = sw.registration.scope;
const shellUrl = new URL('./', scope).href;

sw.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName(manifest.version))
      .then((cache) =>
        cache.addAll(
          manifest.files.map((f) => new Request(new URL(f, scope).href, { cache: 'no-cache' })),
        ),
      ),
  );
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(staleCaches(names, manifest.version).map((n) => caches.delete(n))),
      )
      .then(() => sw.clients.claim()),
  );
});

sw.addEventListener('fetch', (event) => {
  const { request } = event;
  const handling = classify(request, scope, manifest.files);
  if (handling === 'passthrough') return;
  if (handling === 'login') {
    // Network first so the access gateway can answer (redirect is passed on unchanged); offline or slow: cached shell.
    const network = withTimeout(
      fetch(request), // guard-ignore: network-first login navigation (US-020, ADR-0012)
      LOGIN_NAVIGATION_TIMEOUT_MS,
    );
    event.respondWith(
      network.catch(() =>
        caches
          .open(cacheName(manifest.version))
          .then((cache) => cache.match(shellUrl, { ignoreSearch: true }))
          .then((hit) => hit ?? Response.error()),
      ),
    );
    // Back from the sign-in the session is valid again: look for a new app version now (US-020/AK-6). Earlier
    // update checks failed at the gateway, and WebKit does not repeat the check on the next navigation.
    event.waitUntil(
      network
        .then((response) => (response.ok ? sw.registration.update() : undefined))
        .then(
          () => undefined,
          () => undefined,
        ),
    );
    return;
  }
  const target = handling === 'shell' ? shellUrl : request;
  event.respondWith(
    caches
      .open(cacheName(manifest.version))
      .then((cache) => cache.match(target, { ignoreSearch: true }))
      .then((hit) => hit ?? fetch(request)), // guard-ignore: network fallback of the worker (ADR-0009)
  );
});

sw.addEventListener('message', (event) => {
  const data: unknown = event.data;
  if (
    typeof data === 'object' &&
    data !== null &&
    (data as { type?: unknown }).type === 'SKIP_WAITING'
  ) {
    void sw.skipWaiting();
  }
});
