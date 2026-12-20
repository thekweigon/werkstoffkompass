import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { goBack, navigate, useRoute } from './navigation';

// Task US-001/T1 (ADR-0004); supports US-003/AK-4 (back keeps search and filters).
describe('navigation (US-001/T1)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('useRoute follows navigate and replace', () => {
    const { result } = renderHook(() => useRoute());
    expect(result.current).toEqual({ name: 'overview', query: {} });

    act(() => navigate({ name: 'detail', id: '1.4301' }));
    expect(result.current).toEqual({ name: 'detail', id: '1.4301' });
    expect(window.location.hash).toBe('#/material/1.4301');

    act(() => navigate({ name: 'overview', query: { q: 'x' } }, { replace: true }));
    expect(result.current).toEqual({ name: 'overview', query: { q: 'x' } });
  });

  it('useRoute reacts to hashchange', () => {
    const { result } = renderHook(() => useRoute());
    act(() => {
      window.location.hash = '#/material/abc';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(result.current).toEqual({ name: 'detail', id: 'abc' });
  });

  it('replace does not add a history entry, push does', () => {
    const before = window.history.length;
    navigate({ name: 'overview', query: { q: 'a' } }, { replace: true });
    expect(window.history.length).toBe(before);
    navigate({ name: 'detail', id: 'x' });
    expect(window.history.length).toBe(before + 1);
  });

  it('goBack uses history.back() when an in-app entry exists', () => {
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    navigate({ name: 'detail', id: 'x' });
    goBack({ name: 'overview', query: {} });
    expect(back).toHaveBeenCalledOnce();
  });

  it('goBack navigates to the fallback without an in-app entry', () => {
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    window.history.replaceState(null, '', '/#/material/x');
    goBack({ name: 'overview', query: {} });
    expect(back).not.toHaveBeenCalled();
    expect(window.location.hash).toBe('#/');
  });
});
