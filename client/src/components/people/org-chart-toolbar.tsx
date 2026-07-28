'use client';

import { Download, LocateFixed } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/search-input';
import { OrgChartViewSettingsPopover } from './org-chart-view-settings';
import type { OrgChartViewSettings } from './use-org-chart-view-settings';

export interface OrgChartToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  onFindMe?: () => void;
  onExport: () => void;
  settings: OrgChartViewSettings;
  onToggleSetting: (key: keyof OrgChartViewSettings) => void;
}

export function OrgChartToolbar({
  search,
  onSearchChange,
  onFindMe,
  onExport,
  settings,
  onToggleSetting,
}: OrgChartToolbarProps) {
  const t = useTranslations('OrgChart');

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchInput
        id="org-chart-search"
        label={t('searchLabel')}
        value={search}
        onChange={onSearchChange}
        placeholder={t('searchPlaceholder')}
        className="min-w-[200px] flex-1"
      />
      {onFindMe && (
        <Button variant="secondary" icon={LocateFixed} onClick={onFindMe}>
          {t('findMe')}
        </Button>
      )}
      <OrgChartViewSettingsPopover settings={settings} onToggle={onToggleSetting} />
      <Button variant="secondary" icon={Download} onClick={onExport}>
        {t('export')}
      </Button>
    </div>
  );
}
