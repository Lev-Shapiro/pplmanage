'use client';

import { useTranslations } from 'next-intl';
import { cn } from '@/shared/cn';

export type OrgChartTabKey = 'people' | 'departments';

export interface OrgChartTabsProps {
  value: OrgChartTabKey;
  onChange: (value: OrgChartTabKey) => void;
}

export function OrgChartTabs({ value, onChange }: OrgChartTabsProps) {
  const t = useTranslations('OrgChart');

  const tabs: { key: OrgChartTabKey; labelKey: 'peopleTab' | 'departmentsTab' }[] = [
    { key: 'people', labelKey: 'peopleTab' },
    { key: 'departments', labelKey: 'departmentsTab' },
  ];

  return (
    <div role="tablist" aria-label={t('tabListLabel')} className="flex w-fit gap-1 rounded-md bg-field p-1">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          id={`org-chart-tab-${tab.key}`}
          aria-selected={value === tab.key}
          aria-controls={`org-chart-panel-${tab.key}`}
          onClick={() => onChange(tab.key)}
          className={cn(
            'rounded-[4px] px-3 py-1.5 text-[13px] font-semibold transition-colors',
            value === tab.key ? 'bg-surface text-ink shadow-card' : 'text-muted',
          )}
        >
          {t(tab.labelKey)}
        </button>
      ))}
    </div>
  );
}
