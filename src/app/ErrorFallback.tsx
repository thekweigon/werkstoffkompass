import { useI18n } from '../i18n';

export function ErrorFallback() {
  const { t } = useI18n();
  return <p>{t('common:app.error')}</p>;
}
