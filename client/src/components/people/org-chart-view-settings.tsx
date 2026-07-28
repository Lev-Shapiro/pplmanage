'use client';

import { useState } from 'react';
import { Settings2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Popover } from '@/components/ui/popover';
import type { OrgChartViewSettings } from './use-org-chart-view-settings';

export interface OrgChartViewSettingsPopoverProps {
  settings: OrgChartViewSettings;
  onToggle: (key: keyof OrgChartViewSettings) => void;
}

const TOGGLES: { key: keyof OrgChartViewSettings; labelKey: string }[] = [
  { key: 'showAvatars', labelKey: 'settingsShowAvatars' },
  { key: 'showPositions', labelKey: 'settingsShowPositions' },
  { key: 'showConnectors', labelKey: 'settingsShowConnectors' },
];

export function OrgChartViewSettingsPopover({ settings, onToggle }: OrgChartViewSettingsPopoverProps) {
  const t = useTranslations('OrgChart');
  const [open, setOpen] = useState(false);

  return (
    <Popover
      align="end"
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="secondary" icon={Settings2} onClick={() => setOpen((value) => !value)}>
          {t('viewSettings')}
        </Button>
      }
    >
      <div className="flex w-56 flex-col gap-2 p-3">
        {TOGGLES.map(({ key, labelKey }) => (
          <div key={key} className="flex items-center gap-2">
            <input
              id={`org-chart-setting-${key}`}
              type="checkbox"
              checked={settings[key]}
              onChange={() => onToggle(key)}
              className="h-4 w-4 rounded border-border"
            />
            <label htmlFor={`org-chart-setting-${key}`} className="text-[13px] text-ink">
              {t(labelKey)}
            </label>
          </div>
        ))}
      </div>
    </Popover>
  );
}
