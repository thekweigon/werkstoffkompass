import { describe, expect, it, vi } from 'vitest';
import { createAppUpdatePort } from './serviceWorker';

function fakeContainer(overrides: Partial<Record<string, unknown>> = {}) {
  const waiting = { postMessage: vi.fn() };
  const regListeners: Record<string, () => void> = {};
  const registration = {
    waiting: null as unknown,
    active: null as unknown,
    installing: null as unknown,
    update: vi.fn().mockResolvedValue(undefined),
    addEventListener: (type: string, cb: () => void) => {
      regListeners[type] = cb;
    },
  };
  const ctrlListeners: Record<string, () => void> = {};
  const container = {
    controller: {} as unknown,
    register: vi.fn().mockResolvedValue(registration),
    addEventListener: (type: string, cb: () => void) => {
      ctrlListeners[type] = cb;
    },
    ...overrides,
  };
  return {
    container: container as unknown as ServiceWorkerContainer,
    registration,
    waiting,
    regListeners,
    ctrlListeners,
  };
}

describe('appUpdates port (US-005/AK-3)', () => {
  it('US-005/AK-3: register is a no-op without service worker support', async () => {
    const port = createAppUpdatePort({ enabled: true, container: undefined });
    // jsdom has no navigator.serviceWorker, so the default lookup yields undefined
    await expect(port.register()).resolves.toBeUndefined();
  });

  it('US-005/AK-3: a throwing register does not surface an error', async () => {
    const { container } = fakeContainer({
      register: vi.fn().mockRejectedValue(new Error('denied')),
    });
    const port = createAppUpdatePort({ enabled: true, container });
    await expect(port.register()).resolves.toBeUndefined();
    await expect(port.checkForUpdate()).resolves.toBeUndefined();
    expect(() => port.applyUpdate()).not.toThrow();
  });

  it('US-005/AK-3: a synchronously throwing register does not surface an error', async () => {
    const { container } = fakeContainer({
      register: () => {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
    await expect(
      createAppUpdatePort({ enabled: true, container }).register(),
    ).resolves.toBeUndefined();
  });

  it('US-005/AK-3: does not register when disabled (development)', async () => {
    const { container } = fakeContainer();
    await createAppUpdatePort({ enabled: false, container }).register();
    expect(container.register).not.toHaveBeenCalled();
  });

  it('US-005/AK-3: registers ./sw.js with scope ./ and no HTTP cache for the script', async () => {
    const { container } = fakeContainer();
    await createAppUpdatePort({ enabled: true, container }).register();
    expect(container.register).toHaveBeenCalledWith('./sw.js', {
      scope: './',
      updateViaCache: 'none',
    });
  });

  it('US-005/AK-4 (Vorbereitung US-008): reports a waiting worker only while an older worker controls the page', async () => {
    const first = fakeContainer({ controller: null });
    first.registration.waiting = first.waiting;
    const p1 = createAppUpdatePort({ enabled: true, container: first.container });
    const cb1 = vi.fn();
    p1.onUpdateReady(cb1);
    await p1.register();
    expect(cb1).not.toHaveBeenCalled();

    const second = fakeContainer();
    second.registration.waiting = second.waiting;
    second.registration.active = {}; // the older worker
    const p2 = createAppUpdatePort({ enabled: true, container: second.container });
    await p2.register();
    const cb2 = vi.fn();
    p2.onUpdateReady(cb2);
    expect(cb2).toHaveBeenCalledTimes(1);
  });

  it('US-005/AK-4 (Vorbereitung US-008): applyUpdate sends SKIP_WAITING and reloads once on controllerchange', async () => {
    const { container, registration, waiting, ctrlListeners } = fakeContainer();
    registration.waiting = waiting;
    registration.active = {};
    const reload = vi.fn();
    const port = createAppUpdatePort({ enabled: true, container, reload });
    await port.register();
    port.applyUpdate();
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    ctrlListeners.controllerchange?.();
    ctrlListeners.controllerchange?.();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('US-005/AK-4 (Vorbereitung US-008): checkForUpdate is throttled to once per 60 s', async () => {
    const { container, registration } = fakeContainer();
    let t = 1_000;
    const port = createAppUpdatePort({ enabled: true, container, now: () => t });
    await port.register();
    await port.checkForUpdate();
    t += 59_000;
    await port.checkForUpdate();
    expect(registration.update).toHaveBeenCalledTimes(1);
    t += 2_000;
    await port.checkForUpdate();
    expect(registration.update).toHaveBeenCalledTimes(2);
  });

  function installing(first: ReturnType<typeof fakeContainer>) {
    const listeners: Record<string, () => void> = {};
    const worker = {
      state: 'installing',
      addEventListener: (type: string, fn: () => void) => {
        listeners[type] = fn;
      },
    };
    first.registration.installing = worker;
    first.regListeners.updatefound?.();
    return {
      worker,
      change: (state: string) => {
        worker.state = state;
        listeners.statechange?.();
      },
    };
  }

  it('US-008/AK-7: the very first worker is no update, even if WebKit already shows the controller at its "installed" event', async () => {
    for (const active of [null, 'self']) {
      const f = fakeContainer({ controller: null });
      const port = createAppUpdatePort({ enabled: true, container: f.container });
      const cb = vi.fn();
      port.onUpdateReady(cb);
      await port.register();
      const w = installing(f);
      // clients.claim() of this worker is visible before its "installed" event is handled
      (f.container as unknown as { controller: unknown }).controller = {};
      f.registration.active = active === 'self' ? w.worker : null;
      w.change('installed');
      w.change('activating');
      w.change('activated');
      expect(cb).not.toHaveBeenCalled();
    }
  });

  it('US-008/AK-7: a worker that installs while an older one is active and controls the page is reported once installed', async () => {
    const f = fakeContainer();
    f.registration.active = {};
    const port = createAppUpdatePort({ enabled: true, container: f.container });
    const cb = vi.fn();
    port.onUpdateReady(cb);
    await port.register();
    const w = installing(f);
    w.change('installing');
    expect(cb).not.toHaveBeenCalled();
    w.change('installed');
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('US-008/AK-7: a waiting first worker without an active one is no update', async () => {
    const f = fakeContainer();
    f.registration.waiting = f.waiting;
    const port = createAppUpdatePort({ enabled: true, container: f.container });
    const cb = vi.fn();
    port.onUpdateReady(cb);
    await port.register();
    expect(cb).not.toHaveBeenCalled();
  });

  it('US-008/AK-7: two workers in one session: the first install is no update, the second one is', async () => {
    const f = fakeContainer({ controller: null });
    const port = createAppUpdatePort({ enabled: true, container: f.container });
    const cb = vi.fn();
    port.onUpdateReady(cb);
    await port.register();
    // W1 installs for the first time (WebKit already shows the controller at "installed")
    const w1 = installing(f);
    (f.container as unknown as { controller: unknown }).controller = {};
    f.registration.active = w1.worker;
    w1.change('installed');
    w1.change('activated');
    expect(cb).not.toHaveBeenCalled();
    // W2 installs later in the same session while W1 is active and controls the page
    const w2 = installing(f);
    w2.change('installed');
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('US-008/AK-8: without a waiting worker (another tab took over) "Jetzt neu laden" reloads once', async () => {
    const { container, registration } = fakeContainer();
    registration.active = {};
    const reload = vi.fn();
    const port = createAppUpdatePort({ enabled: true, container, reload });
    await port.register();
    port.applyUpdate();
    port.applyUpdate();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('US-008/AK-8: without any registration applyUpdate does nothing', () => {
    const reload = vi.fn();
    const { container } = fakeContainer();
    createAppUpdatePort({ enabled: true, container, reload }).applyUpdate();
    expect(reload).not.toHaveBeenCalled();
  });
});
