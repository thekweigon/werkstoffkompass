import { afterEach, describe, expect, it, vi } from 'vitest';
import { onOnline, onResume } from './lifecycle';

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('lifecycle', () => {
  afterEach(() => {
    Reflect.deleteProperty(document, 'visibilityState');
  });

  it('US-006/AK-7: onResume fires only when the page becomes visible, and unsubscribes', () => {
    const cb = vi.fn();
    const off = onResume(cb);
    setVisibility('hidden');
    expect(cb).not.toHaveBeenCalled();
    setVisibility('visible');
    expect(cb).toHaveBeenCalledTimes(1);
    off();
    setVisibility('visible');
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('US-006/AK-7: onOnline fires on the window "online" event, and unsubscribes', () => {
    const cb = vi.fn();
    const off = onOnline(cb);
    window.dispatchEvent(new Event('online'));
    expect(cb).toHaveBeenCalledTimes(1);
    off();
    window.dispatchEvent(new Event('online'));
    expect(cb).toHaveBeenCalledTimes(1);
  });
});
