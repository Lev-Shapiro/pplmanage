import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { cn } from '@/shared/cn';

export type PeopleDataTab = 'PERSONAL' | 'WORK' | 'COMPENSATION';

export const PEOPLE_DATA_TABS: { tab: PeopleDataTab; labelKey: string }[] = [
  { tab: 'PERSONAL', labelKey: 'tabPersonal' },
  { tab: 'WORK', labelKey: 'tabWork' },
  { tab: 'COMPENSATION', labelKey: 'tabCompensation' },
];

export interface PeopleDataTabsProps {
  activeTab: PeopleDataTab;
}

export function PeopleDataTabs({ activeTab }: PeopleDataTabsProps) {
  const t = useTranslations('Settings.peopleData');

  return (
    <div className="flex items-center gap-5">
      {PEOPLE_DATA_TABS.map(({ tab, labelKey }) => (
        <Link
          key={tab}
          href={`/settings/people-data?tab=${tab}`}
          prefetch={false}
          className={cn(
            'border-b-2 pb-2 text-sm',
            tab === activeTab
              ? 'border-primary font-semibold text-ink'
              : 'border-transparent font-medium text-muted hover:text-ink',
          )}
        >
          {t(labelKey)}
        </Link>
      ))}
    </div>
  );
}
