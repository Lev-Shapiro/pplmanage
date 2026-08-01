'use client';

import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

export function LanguageSwitcher() {
  const t = useTranslations('Auth');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const handleChange = (nextLocale: string) => {
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <select
      aria-label={t('languageSwitcherLabel')}
      value={locale}
      onChange={(event) => handleChange(event.target.value)}
      className="rounded-md border border-border bg-field px-2 py-1 text-[12px] font-medium text-muted"
    >
      {routing.locales.map((option) => (
        <option key={option} value={option} className="text-ink">
          {t(option === 'en' ? 'languageEnglish' : 'languageUkrainian')}
        </option>
      ))}
    </select>
  );
}
