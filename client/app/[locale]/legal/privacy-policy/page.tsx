import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export default function PrivacyPolicyPage() {
  const t = useTranslations('Legal');

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-ink">{t('privacyPolicyTitle')}</h1>
      <p className="text-sm text-muted">{t('privacyPolicyBody')}</p>
      <Link href="/auth/sign-in" className="text-[12px] font-semibold text-link">
        {t('backToSignIn')}
      </Link>
    </div>
  );
}
