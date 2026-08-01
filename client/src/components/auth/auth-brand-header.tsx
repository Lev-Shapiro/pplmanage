import { useTranslations } from 'next-intl';
import { LanguageSwitcher } from './language-switcher';

export function AuthBrandHeader() {
  const t = useTranslations('Navbar');

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-[13px] font-bold text-ink">
          GC
        </span>
        <span className="text-sm font-semibold text-ink">{t('brandName')}</span>
      </div>
      <LanguageSwitcher />
    </div>
  );
}
