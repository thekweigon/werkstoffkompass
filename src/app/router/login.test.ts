import { afterEach, describe, expect, it, vi } from 'vitest';
import { classify } from '../../sw/strategy';
import { LOGIN_HREF, clearLoginMarker } from './login';

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('login marker (US-020/AK-5)', () => {
  it('US-020/AK-5: the sign-in link targets the scope root with the "login" marker', () => {
    expect(LOGIN_HREF).toBe('./?login');
    expect(new URL(LOGIN_HREF, 'https://x.test/app/').search).toBe('?login');
  });

  it('US-020/AK-5: the service worker classifies the navigation to the sign-in link as "login"', () => {
    const scope = 'https://x.test/app/';
    const url = new URL(LOGIN_HREF, scope).href;
    expect(classify({ url, method: 'GET', mode: 'navigate' }, scope, [])).toBe('login');
  });

  it('US-020/AK-5: removes ?login and keeps other query parts, hash and history state', () => {
    window.history.replaceState({ wkDepth: 2 }, '', '/?login&x=1#/material/a');
    clearLoginMarker();
    expect(window.location.search).toBe('?x=1');
    expect(window.location.hash).toBe('#/material/a');
    expect(window.history.state).toEqual({ wkDepth: 2 });
  });

  it('US-020/AK-5: drops the whole query when only the marker was present', () => {
    window.history.replaceState(null, '', '/?login');
    clearLoginMarker();
    expect(window.location.search).toBe('');
  });

  it('US-020/AK-5: without the marker the history is not touched', () => {
    window.history.replaceState(null, '', '/?x=1');
    const spy = vi.spyOn(window.history, 'replaceState');
    clearLoginMarker();
    expect(spy).not.toHaveBeenCalled();
  });
});
