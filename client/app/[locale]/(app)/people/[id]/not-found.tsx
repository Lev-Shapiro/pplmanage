'use client';

import { UserX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { EmptyState } from '@/components/ui/empty-state';

export default function PersonProfileNotFound() {
  const t = useTranslations('PersonProfile');

  return (
    <div
      data-testid="person-profile-not-found"
      className="mx-auto flex w-full flex-1 flex-col items-center justify-center gap-3 p-6 xl:max-w-[1130px]"
    >
      <EmptyState icon={UserX} title={t('notFoundTitle')} />
      <Link href="/people/directory" className="text-sm font-medium text-link hover:underline">
        {t('notFoundBackLink')}
      </Link>
    </div>
  );
}
