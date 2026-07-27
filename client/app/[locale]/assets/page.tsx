'use client';

import { useTranslations } from 'next-intl';

export default function AssetsPage() {
  const t = useTranslations('Nav');

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold text-ink">{t('assets')}</h1>
    </div>
  );
}
