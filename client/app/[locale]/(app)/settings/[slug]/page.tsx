import { notFound } from 'next/navigation';
import { Settings } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { EmptyState } from '@/components/ui/empty-state';
import { findSettingsEntry } from '@/components/settings/settings-entries';
import { SettingsPageHeader } from '@/components/settings/settings-page-header';

export interface SettingsPlaceholderPageProps {
  params: Promise<{ slug: string }>;
}

export default async function SettingsPlaceholderPage({ params }: SettingsPlaceholderPageProps) {
  const { slug } = await params;

  if (!findSettingsEntry(slug)) {
    notFound();
  }

  const t = await getTranslations('Settings');

  return (
    <div className="flex flex-1 flex-col">
      <SettingsPageHeader
        backHref="/settings"
        backLabel={t('back')}
        title={t(`entry.${slug}`)}
        className="pb-4"
      />
      <EmptyState
        icon={Settings}
        title={t('placeholder.title')}
        description={t('placeholder.description')}
        className="flex-1"
      />
    </div>
  );
}
