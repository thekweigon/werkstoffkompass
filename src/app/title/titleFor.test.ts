import { describe, expect, it } from 'vitest';
import { CatalogLoadError, parseCatalog } from '../../catalog';
import { defaultRegistry } from '../../i18n/defaultRegistry';
import { createTranslate } from '../../i18n';
import deTitle from '../../i18n/locales/de/title.json';
import frTitle from '../../i18n/locales/fr/title.json';
import empty from '../../test/fixtures/empty.catalog.json';
import small from '../../test/fixtures/small.catalog.json';
import type { CatalogState } from '../catalog';
import { ROUTE_NAMES, type Route } from '../router/route';
import { titleFor } from './titleFor';

type TitleTexts = typeof deTitle;
const LANGUAGES: [string, TitleTexts][] = [
  ['de', deTitle],
  ['fr', frTitle],
];

const catalog = parseCatalog(small);
const material = catalog.materials[0]!;
const ready: CatalogState = {
  status: 'ready',
  catalog,
  sorted: catalog.materials,
  origin: 'network',
};
const emptyCatalog = parseCatalog(empty);
const readyEmpty: CatalogState = {
  status: 'ready',
  catalog: emptyCatalog,
  sorted: [],
  origin: 'network',
};
const loading: CatalogState = { status: 'loading' };
const failed: CatalogState = { status: 'error', error: new CatalogLoadError('network') };

const routes: Record<(typeof ROUTE_NAMES)[number], Route> = {
  overview: { name: 'overview', query: {} },
  detail: { name: 'detail', id: material.id },
  notFound: { name: 'notFound' },
};

describe.each(LANGUAGES)('titleFor (%s)', (lang, texts) => {
  const t = createTranslate(defaultRegistry, lang, { strict: true });
  const withApp = (part: string) => `${part}${texts.separator}${texts.app}`;

  it('US-014/AK-1: overview shows the view name and the app name', () => {
    expect(titleFor(routes.overview, ready, t)).toBe(withApp(texts.overview));
  });

  it('US-014/AK-2: detail shows number and short name untranslated', () => {
    expect(titleFor(routes.detail, ready, t)).toBe(withApp(`${material.number} ${material.name}`));
  });

  it('US-014/AK-3: unknown material id shows "not found"', () => {
    expect(titleFor({ name: 'detail', id: 'does-not-exist' }, ready, t)).toBe(
      withApp(texts.notFound),
    );
  });

  it('US-014/AK-4: loading and error show the app name (detail: plus view name)', () => {
    for (const state of [loading, failed]) {
      expect(titleFor(routes.overview, state, t)).toBe(texts.app);
      expect(titleFor(routes.notFound, state, t)).toBe(texts.app);
      expect(titleFor(routes.detail, state, t)).toBe(withApp(texts.material));
    }
  });

  it('US-014/AK-4: an empty catalog gives a regular title without placeholders', () => {
    expect(titleFor(routes.overview, readyEmpty, t)).toBe(withApp(texts.overview));
  });

  it('US-014/AK-8: every route in every state yields a non-empty title without "undefined"', () => {
    for (const name of ROUTE_NAMES) {
      for (const state of [loading, failed, ready, readyEmpty]) {
        const title = titleFor(routes[name], state, t);
        expect(title.trim()).not.toBe('');
        expect(title).not.toMatch(/undefined|\{|\}/);
        expect(title.endsWith(texts.app)).toBe(true);
      }
    }
  });
});
