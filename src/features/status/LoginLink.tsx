import { LOGIN_HREF } from '../../app/router';
import { useI18n } from '../../i18n';

/**
 * "Sign in" as a real link (navigation, US-020/AK-1, AK-4), styled as the primary button.
 * It is rendered outside live regions, so focus and announcements stay untouched.
 */
export function LoginLink() {
  const { t } = useI18n();
  return (
    <a
      href={LOGIN_HREF}
      className="inline-flex min-h-tap max-w-full items-center justify-center rounded-lg bg-accent px-6 font-semibold wrap-anywhere text-accent-contrast"
    >
      {t('status:auth.action')}
    </a>
  );
}
