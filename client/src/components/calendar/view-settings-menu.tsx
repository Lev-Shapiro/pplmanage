'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Popover } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import type { CalendarSettingKey, CalendarSettingState } from '@/shared/calendar-state';

export interface ViewSettingsMenuProps {
  settings: CalendarSettingState;
  onToggle: (key: CalendarSettingKey) => void;
}

const SETTING_KEYS: CalendarSettingKey[] = ['showEmptyRows', 'showPublicHolidays', 'showLeaveRequests'];

export function ViewSettingsMenu({ settings, onToggle }: ViewSettingsMenuProps) {
  const t = useTranslations('Calendar');
  const [open, setOpen] = useState(false);
  const enabledCount = SETTING_KEYS.filter((key) => settings[key]).length;

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      align="end"
      className="w-64 p-2"
      trigger={
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="flex items-center gap-1.5 rounded-md bg-field px-2 py-1 text-xs text-ink"
        >
          {t('viewSettings')}
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-ink">
            {enabledCount}
          </span>
        </button>
      }
    >
      <div className="flex flex-col gap-2 p-1">
        {SETTING_KEYS.map((key) => (
          <div key={key} className="flex items-center justify-between gap-3 px-1 py-1">
            <span className="text-xs text-ink">{t(key)}</span>
            <Switch checked={settings[key]} onCheckedChange={() => onToggle(key)} label={t(key)} />
          </div>
        ))}
      </div>
    </Popover>
  );
}
