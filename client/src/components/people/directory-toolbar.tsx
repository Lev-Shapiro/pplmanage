'use client';

import { useTranslations } from 'next-intl';
import type { FilterOptionsDto, PeopleControllerDirectoryDirection, PeopleControllerDirectorySort } from '@/api/model';
import { SearchInput } from '@/components/ui/search-input';
import { DirectoryAddFilter } from './directory-add-filter';
import type { DirectoryFilterState, FilterFieldKey } from './directory-filters';
import { DirectoryViewSettings } from './directory-view-settings';
import type { DirectoryDisplay } from './use-directory-view-settings';

export interface DirectoryToolbarProps {
  filterOptions: FilterOptionsDto | undefined;
  filters: DirectoryFilterState;
  onToggleFilterValue: (field: FilterFieldKey, value: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  display: DirectoryDisplay;
  onDisplayChange: (display: DirectoryDisplay) => void;
  sort: PeopleControllerDirectorySort;
  onSortChange: (sort: PeopleControllerDirectorySort) => void;
  direction: PeopleControllerDirectoryDirection;
  onDirectionToggle: () => void;
}

export function DirectoryToolbar({
  filterOptions,
  filters,
  onToggleFilterValue,
  search,
  onSearchChange,
  display,
  onDisplayChange,
  sort,
  onSortChange,
  direction,
  onDirectionToggle,
}: DirectoryToolbarProps) {
  const t = useTranslations('Directory');

  return (
    <div className="flex flex-wrap items-center gap-2">
      <DirectoryAddFilter options={filterOptions} filters={filters} onToggleValue={onToggleFilterValue} />
      <SearchInput
        id="directory-search"
        label={t('searchLabel')}
        value={search}
        onChange={onSearchChange}
        placeholder={t('searchPlaceholder')}
        className="min-w-[200px] flex-1"
      />
      <DirectoryViewSettings
        display={display}
        onDisplayChange={onDisplayChange}
        sort={sort}
        onSortChange={onSortChange}
        direction={direction}
        onDirectionToggle={onDirectionToggle}
      />
    </div>
  );
}
