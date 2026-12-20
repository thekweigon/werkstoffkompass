import { CatalogProvider, useCatalog } from './catalog';
import { useI18n } from '../i18n';
import { titleFor } from './title/titleFor';
import { useDocumentTitle } from './title/useDocumentTitle';
import { OverviewPage } from '../features/overview/OverviewPage';
import type { CatalogRepository } from '../catalog';
import { DetailPage } from '../features/detail/DetailPage';
import { ScrollRestorer, useRoute } from './router';
import { AppUpdateProvider } from './updates';
import { UpdateNotices } from '../features/updates/UpdateNotices';
import type { AppUpdatePort } from '../platform';

function Routes() {
  const route = useRoute();
  const { state } = useCatalog();
  const { t } = useI18n();
  useDocumentTitle(titleFor(route, state, t));
  switch (route.name) {
    case 'detail':
      return <DetailPage id={route.id} />;
    case 'overview':
    case 'notFound':
      return (
        <ScrollRestorer id="overview">
          <OverviewPage />
        </ScrollRestorer>
      );
  }
}

/** The catalog is loaded once here, so route changes never reload it. `repository` and `appUpdatePort` are for tests. */
export function App({
  repository,
  appUpdatePort,
}: {
  repository?: CatalogRepository;
  appUpdatePort?: AppUpdatePort;
}) {
  return (
    <CatalogProvider {...(repository ? { repository } : {})}>
      <AppUpdateProvider {...(appUpdatePort ? { port: appUpdatePort } : {})}>
        <UpdateNotices />
        <Routes />
      </AppUpdateProvider>
    </CatalogProvider>
  );
}
