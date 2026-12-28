import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AppUpdatePort } from '../../platform';
import { AppUpdateProvider } from './AppUpdateProvider';

describe('AppUpdateProvider (US-008/T2, review H3)', () => {
  it('US-008/AK-7: after unmount, neither an update-ready event nor a return to the foreground calls the port', () => {
    const listeners = new Set<() => void>();
    const port = {
      register: vi.fn(async () => undefined),
      onUpdateReady: vi.fn((cb: () => void) => {
        listeners.add(cb);
        return () => {
          listeners.delete(cb);
        };
      }),
      applyUpdate: vi.fn(),
      checkForUpdate: vi.fn(async () => undefined),
    } satisfies AppUpdatePort;
    const { unmount } = render(
      <AppUpdateProvider port={port}>
        <p>child</p>
      </AppUpdateProvider>,
    );
    expect(listeners.size).toBe(1);
    unmount();
    expect(listeners.size).toBe(0);
    act(() => {
      listeners.forEach((cb) => cb());
      Object.defineProperty(document, 'visibilityState', {
        value: 'visible',
        configurable: true,
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    Reflect.deleteProperty(document, 'visibilityState');
    expect(port.checkForUpdate).not.toHaveBeenCalled();
    expect(port.applyUpdate).not.toHaveBeenCalled();
  });
});
