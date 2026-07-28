'use client';

import { useState } from 'react';
import { Filter } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCalendarControllerFilters } from '@/api/calendar/calendar';
import type { CalendarFilterOptionDto } from '@/api/model';
import { Select } from '@/components/ui/select';
import { SidePanel } from '@/components/ui/side-panel';
import type { CalendarFilterKey, CalendarFilterState } from '@/shared/calendar-state';

export interface EventsFilterDrawerProps {
  eventType: string;
  onEventTypeChange: (eventType: string) => void;
  filters: CalendarFilterState;
  onToggleFilter: (key: CalendarFilterKey, value: string) => void;
}

interface MultiSelectGroup {
  key: CalendarFilterKey;
  labelKey: string;
  options: CalendarFilterOptionDto[];
}

interface FilterCheckboxRowProps {
  id: string;
  label: string;
  checked: boolean;
  onToggle: () => void;
}

function FilterCheckboxRow({ id, label, checked, onToggle }: FilterCheckboxRowProps) {
  return (
    <div className="flex items-center gap-2">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="h-3.5 w-3.5 accent-primary"
      />
      <label htmlFor={id} className="text-xs text-ink">
        {label}
      </label>
    </div>
  );
}

export function EventsFilterDrawer({ eventType, onEventTypeChange, filters, onToggleFilter }: EventsFilterDrawerProps) {
  const t = useTranslations('Calendar');
  const [open, setOpen] = useState(false);
  const filtersQuery = useCalendarControllerFilters();
  const filtersDto = filtersQuery.data?.data;

  const groups: MultiSelectGroup[] = [
    { key: 'teamIds', labelKey: 'filterTeam', options: filtersDto?.teams ?? [] },
    { key: 'positionIds', labelKey: 'filterPosition', options: filtersDto?.positions ?? [] },
    {
      key: 'departmentIds',
      labelKey: 'filterDepartment',
      options: (filtersDto?.departments ?? []).map(({ value, label }) => ({ value, label })),
    },
    { key: 'divisionIds', labelKey: 'filterDivision', options: filtersDto?.divisions ?? [] },
    { key: 'locationIds', labelKey: 'filterLocation', options: filtersDto?.locations ?? [] },
  ];

  const appliedCount =
    (eventType ? 1 : 0) + groups.reduce((total, group) => total + filters[group.key].length, 0);

  const typeOptions = [
    { value: '', label: t('typeAll') },
    { value: 'birthdays', label: t('typeBirthdays') },
    { value: 'anniversaries', label: t('typeAnniversaries') },
    { value: 'custom', label: t('typeEvents') },
    { value: 'holidays', label: t('typeHolidays') },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs text-ink"
      >
        <Filter size={14} aria-hidden="true" />
        {t('filters')}
        {appliedCount > 0 && (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-ink">
            {appliedCount}
          </span>
        )}
      </button>
      <SidePanel open={open} onClose={() => setOpen(false)} title={t('filters')} closeLabel={t('closeDialog')}>
        <div className="flex flex-col gap-4">
          <Select
            id="events-filter-type"
            label={t('filterType')}
            value={eventType}
            onChange={onEventTypeChange}
            options={typeOptions}
          />
          {groups.map((group) => (
            <div key={group.key} className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-muted">{t(group.labelKey)}</span>
              <div className="flex flex-col gap-1">
                {group.options.map((option) => (
                  <FilterCheckboxRow
                    key={option.value}
                    id={`events-filter-${group.key}-${option.value}`}
                    label={option.label}
                    checked={filters[group.key].includes(option.value)}
                    onToggle={() => onToggleFilter(group.key, option.value)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </SidePanel>
    </>
  );
}
