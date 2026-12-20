import { describe, expect, it } from 'vitest';
import { ROUTE_NAMES, formatRoute, parseRoute, type Route } from './route';

// Task US-001/T1 (ADR-0004); supports US-001/AK-3 (detail address) and US-003/AK-5 (deep link).
describe('route parsing and formatting (US-001/T1)', () => {
  const routes: Route[] = [
    { name: 'overview', query: {} },
    { name: 'overview', query: { q: '1.43 & Ni', group: 'stainless-steel', element: 'Ni' } },
    { name: 'overview', query: { q: 'x', group: 'steel', element: 'Cr', system: 'AISI' } },
    { name: 'overview', query: { system: 'EN & Co' } },
    { name: 'overview', query: { q: 'über +plus' } },
    { name: 'detail', id: '1.4301' },
    { name: 'detail', id: 'a/b c+d?e#f%' },
  ];

  it.each(routes)('round-trips %j', (route) => {
    expect(parseRoute(formatRoute(route))).toEqual(route);
  });

  it('formats the overview without query as #/', () => {
    expect(formatRoute({ name: 'overview', query: {} })).toBe('#/');
  });

  it('URL-encodes the material id', () => {
    expect(formatRoute({ name: 'detail', id: 'a/b c' })).toBe('#/material/a%2Fb%20c');
  });

  it('treats empty and root hashes as overview', () => {
    expect(parseRoute('')).toEqual({ name: 'overview', query: {} });
    expect(parseRoute('#')).toEqual({ name: 'overview', query: {} });
    expect(parseRoute('#/')).toEqual({ name: 'overview', query: {} });
  });

  it('parses query values and ignores unknown or empty keys', () => {
    expect(parseRoute('#/?q=1.43&foo=bar&group=&element=Ni&flag')).toEqual({
      name: 'overview',
      query: { q: '1.43', element: 'Ni' },
    });
  });

  it('decodes + in queries as space and tolerates malformed escapes', () => {
    expect(parseRoute('#/?q=a+b')).toEqual({ name: 'overview', query: { q: 'a b' } });
    expect(parseRoute('#/?q=%E0%A4%A')).toEqual({ name: 'overview', query: {} });
  });

  it('keeps a literal + in a detail id', () => {
    expect(parseRoute('#/material/a+b')).toEqual({ name: 'detail', id: 'a+b' });
  });

  it('maps unknown paths and broken detail addresses to notFound', () => {
    expect(parseRoute('#/unknown')).toEqual({ name: 'notFound' });
    expect(parseRoute('#/material/')).toEqual({ name: 'notFound' });
    expect(parseRoute('#/material/%E0%A4%A')).toEqual({ name: 'notFound' });
    expect(parseRoute('#/material/a/b')).toEqual({ name: 'notFound' });
  });

  it('formats notFound as the overview address', () => {
    expect(formatRoute({ name: 'notFound' })).toBe('#/');
  });
});

describe('system parameter (US-010/AK-4)', () => {
  it('US-010/AK-4: the norm system is a parameter of the address and survives a round trip', () => {
    expect(formatRoute({ name: 'overview', query: { system: 'AISI' } })).toBe('#/?system=AISI');
    expect(parseRoute('#/?system=AISI')).toEqual({ name: 'overview', query: { system: 'AISI' } });
    expect(parseRoute('#/?system=')).toEqual({ name: 'overview', query: {} });
  });
});

describe('ROUTE_NAMES (US-014/AK-8)', () => {
  it('US-014/AK-8: every parsed route name is listed, so each one needs a title', () => {
    const addresses = ['', '#/', '#/?q=a', '#/material/1.4301', '#/nowhere', '#/material/'];
    for (const address of addresses) {
      expect(ROUTE_NAMES).toContain(parseRoute(address).name);
    }
    expect(new Set(ROUTE_NAMES).size).toBe(ROUTE_NAMES.length);
  });
});
