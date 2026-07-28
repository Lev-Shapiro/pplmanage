'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useCalendarControllerFilters } from '@/api/calendar/calendar';
import type { CalendarDepartmentOptionDto, CalendarFilterOptionDto } from '@/api/model';
import { Popover } from '@/components/ui/popover';
import { SearchInput } from '@/components/ui/search-input';
import type { CalendarFilterKey, CalendarFilterState } from '@/shared/calendar-state';
import { cn } from '@/shared/cn';

export interface CalendarFilterDropdownProps {
  filters: CalendarFilterState;
  onToggle: (key: CalendarFilterKey, value: string) => void;
}

interface FilterOption {
  value: string;
  label: string;
  depth: number;
}

interface FilterGroup {
  key: CalendarFilterKey;
  label: string;
  options: FilterOption[];
}

function flatOptions(options: CalendarFilterOptionDto[]): FilterOption[] {
  return options.map((option) => ({ ...option, depth: 0 }));
}

function departmentDepth(
  department: CalendarDepartmentOptionDto,
  departmentsById: Map<string, CalendarDepartmentOptionDto>,
): number {
  let depth = 0;
  let parentId = department.parentId;
  const visited = new Set<string>();

  while (parentId && !visited.has(parentId)) {
    visited.add(parentId);
    const parent = departmentsById.get(parentId);
    if (!parent) break;
    depth += 1;
    parentId = parent.parentId;
  }

  return depth;
}

function departmentOptions(departments: CalendarDepartmentOptionDto[]): FilterOption[] {
  const departmentsById = new Map(departments.map((department) => [department.value, department]));
  return departments.map((department) => ({
    value: department.value,
    label: department.label,
    depth: departmentDepth(department, departmentsById),
  }));
}

export function CalendarFilterDropdown({ filters, onToggle }: CalendarFilterDropdownProps) {
  const t = useTranslations('Calendar');
  const filtersQuery = useCalendarControllerFilters();
  const [open, setOpen] = useState(false);
  const [openGroupKey, setOpenGroupKey] = useState<CalendarFilterKey | null>(null);
  const [search, setSearch] = useState('');

  const groups: FilterGroup[] = useMemo(() => {
    const filtersDto = filtersQuery.data?.data;
    if (!filtersDto) {
      return [];
    }

    return [
      { key: 'employeeIds', label: t('filterPeople'), options: flatOptions(filtersDto.people) },
      { key: 'positionIds', label: t('filterPosition'), options: flatOptions(filtersDto.positions) },
      { key: 'departmentIds', label: t('filterDepartment'), options: departmentOptions(filtersDto.departments) },
      { key: 'divisionIds', label: t('filterDivision'), options: flatOptions(filtersDto.divisions) },
      { key: 'locationIds', label: t('filterLocation'), options: flatOptions(filtersDto.locations) },
      { key: 'teamIds', label: t('filterTeam'), options: flatOptions(filtersDto.teams) },
      { key: 'leaveTypeIds', label: t('filterLeaveType'), options: flatOptions(filtersDto.leaveTypes) },
      { key: 'statuses', label: t('filterStatus'), options: flatOptions(filtersDto.statuses) },
    ];
  }, [filtersQuery.data, t]);

  const selectedCount = Object.values(filters).reduce((total, values) => total + values.length, 0);
  const hasFilters = selectedCount > 0;
  const query = search.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!query) {
      return [];
    }

    return groups.flatMap((group) =>
      group.options
        .filter((option) => option.label.toLowerCase().includes(query))
        .map((option) => ({ group, option })),
    );
  }, [groups, query]);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setSearch('');
      setOpenGroupKey(null);
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={handleOpenChange}
      className="w-72 p-2"
      trigger={
        <button
          type="button"
          onClick={() => handleOpenChange(!open)}
          className={cn(
            'flex items-center gap-1.5 rounded-md px-2 py-1 text-xs',
            hasFilters ? 'bg-field text-ink' : 'border border-dashed border-border text-muted',
          )}
        >
          {hasFilters ? t('filters') : t('addFilter')}
          {hasFilters && (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-ink">
              {selectedCount}
            </span>
          )}
        </button>
      }
    >
      <div className="flex flex-col gap-2">
        <SearchInput
          id="calendar-filter-search"
          label={t('searchPlaceholder')}
          value={search}
          onChange={setSearch}
          placeholder={t('searchPlaceholder')}
        />
        <div className="max-h-72 overflow-y-auto">
          {query.length > 0 ? (
            searchResults.length > 0 ? (
              searchResults.map(({ group, option }) => (
                <FilterOptionRow
                  key={`${group.key}-${option.value}`}
                  id={`calendar-filter-search-${group.key}-${option.value}`}
                  label={`${group.label} → ${option.label}`}
                  checked={filters[group.key].includes(option.value)}
                  onToggle={() => onToggle(group.key, option.value)}
                />
              ))
            ) : (
              <p className="px-2 py-3 text-xs text-muted">{t('noResults')}</p>
            )
          ) : (
            groups.map((group) => (
              <div key={group.key} className="border-b border-border last:border-b-0">
                <button
                  type="button"
                  onClick={() => setOpenGroupKey((current) => (current === group.key ? null : group.key))}
                  className="flex w-full items-center justify-between px-2 py-1.5 text-left text-xs font-medium text-ink"
                >
                  {group.label}
                  {filters[group.key].length > 0 && (
                    <span className="text-[10px] text-muted">{filters[group.key].length}</span>
                  )}
                </button>
                {openGroupKey === group.key && (
                  <div className="pb-1">
                    {group.options.map((option) => (
                      <FilterOptionRow
                        key={option.value}
                        id={`calendar-filter-${group.key}-${option.value}`}
                        label={option.label}
                        depth={option.depth}
                        checked={filters[group.key].includes(option.value)}
                        onToggle={() => onToggle(group.key, option.value)}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </Popover>
  );
}

interface FilterOptionRowProps {
  id: string;
  label: string;
  checked: boolean;
  onToggle: () => void;
  depth?: number;
}

function FilterOptionRow({ id, label, checked, onToggle, depth = 0 }: FilterOptionRowProps) {
  return (
    <div
      className="flex items-center gap-2 rounded px-2 py-1 hover:bg-canvas"
      style={{ paddingLeft: `${depth * 12 + 8}px` }}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="h-3.5 w-3.5 accent-primary"
      />
      <label htmlFor={id} className="flex-1 cursor-pointer truncate text-xs text-ink">
        {label}
      </label>
    </div>
  );
}
