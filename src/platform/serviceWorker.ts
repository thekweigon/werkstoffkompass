// App update port (ADR-0009, ADR-0005): the only place that talks to navigator.serviceWorker (guard G1/G11).

export interface AppUpdatePort {
  /** Registers the service worker (production only, after 'load'). No-op without support; never throws (US-005/AK-3). */
  register(): Promise<void>;
  /** Called when a new app version waits for activation (US-008). Returns an unsubscribe function. */
  onUpdateReady(cb: () => void): () => void;
  /** Tells the waiting worker to take over and reloads the page once; without a waiting worker (another tab took over) reloads at once (US-008). */
  applyUpdate(): void;
  /** `registration.update()`, throttled to once per 60 s (US-008). */
  checkForUpdate(): Promise<void>;
}

export interface AppUpdateOptions {
  enabled: boolean;
  container?: ServiceWorkerContainer | undefined;
  now?: () => number;
  reload?: () => void;
  throttleMs?: number;
}

export function createAppUpdatePort(options: AppUpdateOptions): AppUpdatePort {
  const { enabled } = options;
  const now = options.now ?? (() => Date.now());
  const reload = options.reload ?? (() => window.location.reload());
  const throttleMs = options.throttleMs ?? 60_000;
  const listeners = new Set<() => void>();
  let registration: ServiceWorkerRegistration | null = null;
  let ready = false;
  let lastCheck = -Infinity;
  let reloaded = false;

  const container = (): ServiceWorkerContainer | undefined => {
    try {
      return options.container ?? window.navigator.serviceWorker;
    } catch {
      return undefined;
    }
  };

  const markReady = () => {
    ready = true;
    listeners.forEach((cb) => cb());
  };

  const watch = (reg: ServiceWorkerRegistration, sw: ServiceWorkerContainer) => {
    // An update only counts when an older worker (registration.active, not the new one itself) controls the page.
    // `sw.controller` alone is not enough: WebKit already reports the controller (clients.claim() of the very first
    // worker) while the "installed" event of that first worker is still being handled, which showed a notice
    // without a new version. For the first worker `active` is empty or the worker itself.
    const olderWorkerControls = (candidate: ServiceWorker | null): boolean =>
      sw.controller !== null && !!reg.active && reg.active !== candidate;
    if (reg.waiting && olderWorkerControls(reg.waiting)) markReady();
    reg.addEventListener('updatefound', () => {
      const installing = reg.installing;
      installing?.addEventListener('statechange', () => {
        if (installing.state === 'installed' && olderWorkerControls(installing)) markReady();
      });
    });
  };

  const whenLoaded = (): Promise<void> =>
    new Promise((resolve) => {
      if (document.readyState === 'complete') resolve();
      else window.addEventListener('load', () => resolve(), { once: true });
    });

  return {
    async register() {
      try {
        const sw = container();
        if (!enabled || !sw) return;
        await whenLoaded();
        registration = await sw.register('./sw.js', { scope: './', updateViaCache: 'none' });
        watch(registration, sw);
      } catch {
        // Private mode, blocked storage, ...: the app works as in release 1 (US-005/AK-3).
      }
    },
    onUpdateReady(cb) {
      listeners.add(cb);
      if (ready) cb();
      return () => {
        listeners.delete(cb);
      };
    },
    applyUpdate() {
      try {
        const sw = container();
        if (!sw || !registration) return;
        if (!registration.waiting) {
          // Another tab already activated the new worker: nothing waits any more, a reload starts the new version.
          if (!reloaded) {
            reloaded = true;
            reload();
          }
          return;
        }
        sw.addEventListener('controllerchange', () => {
          if (reloaded) return;
          reloaded = true;
          reload();
        });
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      } catch {
        // ignore: nothing to apply
      }
    },
    async checkForUpdate() {
      if (!registration) return;
      const t = now();
      if (t - lastCheck < throttleMs) return;
      lastCheck = t;
      try {
        await registration.update();
      } catch {
        // offline or blocked: try again later
      }
    },
  };
}

export const appUpdates: AppUpdatePort = createAppUpdatePort({ enabled: import.meta.env.PROD });
