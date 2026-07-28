'use client';

import { useTranslations } from 'next-intl';
import { SearchInput } from '@/components/ui/search-input';
import { useCalendarQueryState } from '@/shared/calendar-state';
import { CalendarFilterDropdown } from './calendar-filter-dropdown';
import { CalendarMonthNav } from './calendar-month-nav';
import { ViewSettingsMenu } from './view-settings-menu';

export function TimelineToolbar() {
  const t = useTranslations('Calendar');
  const { month, setMonth, resetMonth, filters, toggleFilter, settings, toggleSetting, search, setSearch } =
    useCalendarQueryState();

  return (
    <div className="flex items-center gap-2 rounded-card border border-border bg-surface px-3 py-2 shadow-card">
      <CalendarMonthNav variant="stepper" month={month} onChange={setMonth} onReset={resetMonth} />
      <CalendarFilterDropdown filters={filters} onToggle={toggleFilter} />
      <div className="ml-auto flex items-center gap-2">
        <SearchInput
          id="calendar-toolbar-search"
          label={t('searchPlaceholder')}
          value={search}
          onChange={setSearch}
          placeholder={t('searchPlaceholder')}
          className="w-56"
        />
        <ViewSettingsMenu settings={settings} onToggle={toggleSetting} />
      </div>
    </div>
  );
}
