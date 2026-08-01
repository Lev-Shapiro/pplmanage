import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export default function ForgotPasswordPage() {
  const t = useTranslations('Auth');

  return (
    <div className="flex w-full max-w-md flex-col gap-6 rounded-card bg-surface p-8 shadow-card">
      <h1 className="text-2xl font-bold text-ink">{t('forgotTitle')}</h1>
      <p className="text-sm text-muted">{t('forgotDescription')}</p>
      <Link href="/auth/sign-in" className="text-[12px] font-semibold text-link">
        {t('backToSignIn')}
      </Link>
    </div>
  );
}
