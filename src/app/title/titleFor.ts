import type { Route } from '../router/route';
import type { CatalogState } from '../catalog';
import type { Translate } from '../../i18n';
import { findMaterial } from '../../domain/composition';

/** Page title per view (US-014, WCAG 2.4.2): "<view> – <app>"; the app name comes from the text catalog. */
export function titleFor(route: Route, state: CatalogState, t: Translate): string {
  const app = t('title:app');
  const withApp = (part: string) => `${part}${t('title:separator')}${app}`;
  switch (route.name) {
    case 'detail': {
      if (state.status !== 'ready') return withApp(t('title:material'));
      const material = findMaterial(state.catalog, route.id);
      return withApp(material ? `${material.number} ${material.name}` : t('title:notFound'));
    }
    case 'overview':
    case 'notFound':
      return state.status === 'ready' ? withApp(t('title:overview')) : app;
    default: {
      const unreachable: never = route;
      return unreachable;
    }
  }
}
