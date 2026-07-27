'use client';

import { useEffect, useState } from 'react';
import { keepPreviousData } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { PeopleControllerDirectorySort } from '@/api/model';
import { usePeopleControllerDirectory, usePeopleControllerFilterOptions } from '@/api/people/people';
import { DirectoryFilterChips } from '@/components/people/directory-filter-chips';
import { EMPTY_FILTER_STATE, type DirectoryFilterState, type FilterFieldKey } from '@/components/people/directory-filters';
import { DirectoryGrid } from '@/components/people/directory-grid';
import { DirectoryPagination } from '@/components/people/directory-pagination';
import { DirectoryTable } from '@/components/people/directory-table';
import { DirectoryToolbar } from '@/components/people/directory-toolbar';
import { useDirectoryViewSettings } from '@/components/people/use-directory-view-settings';
import { Card, CardBody } from '@/components/ui/card';

export default function PeopleDirectoryPage() {
  const tNav = useTranslations('Nav');
  const t = useTranslations('Directory');

  const [filters, setFilters] = useState<DirectoryFilterState>(EMPTY_FILTER_STATE);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { settings, setDisplay, setSort, toggleDirection } = useDirectoryViewSettings();

  useEffect(() => {
    if (searchInput.trim() === search) {
      return;
    }

    const handle = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(handle);
  }, [searchInput, search]);

  function toggleFilterValue(field: FilterFieldKey, value: string) {
    setFilters((previous) => {
      const current = previous[field];
      const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
      return { ...previous, [field]: next };
    });
    setPage(1);
  }

  function removeFilterValue(field: FilterFieldKey, value: string) {
    setFilters((previous) => ({ ...previous, [field]: previous[field].filter((item) => item !== value) }));
    setPage(1);
  }

  function handleSort(field: PeopleControllerDirectorySort) {
    if (settings.sort === field) {
      toggleDirection();
    } else {
      setSort(field);
    }
    setPage(1);
  }

  function handleDirectionToggle() {
    toggleDirection();
    setPage(1);
  }

  const filterOptionsQuery = usePeopleControllerFilterOptions();
  const directoryQuery = usePeopleControllerDirectory({
    page,
    search: search || undefined,
    sort: settings.sort,
    direction: settings.direction,
    position: filters.position,
    department: filters.department,
    division: filters.division,
    location: filters.location,
    workType: filters.workType,
    jobLevel: filters.jobLevel,
    status: filters.status,
    manager: filters.manager,
    team: filters.team,
  }, { query: { placeholderData: keepPreviousData } });

  const result = directoryQuery.data?.data;
  const items = result?.items ?? [];
  const total = result?.total ?? 0;
  const perPage = result?.perPage ?? 24;
  const resultPage = result?.page ?? page;
  const from = total === 0 ? 0 : (resultPage - 1) * perPage + 1;
  const to = Math.min(resultPage * perPage, total);
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold text-ink">{tNav('directory')}</h1>

      <DirectoryToolbar
        filterOptions={filterOptionsQuery.data?.data}
        filters={filters}
        onToggleFilterValue={toggleFilterValue}
        search={searchInput}
        onSearchChange={setSearchInput}
        display={settings.display}
        onDisplayChange={setDisplay}
        sort={settings.sort}
        onSortChange={handleSort}
        direction={settings.direction}
        onDirectionToggle={handleDirectionToggle}
      />

      <DirectoryFilterChips filters={filters} onRemove={removeFilterValue} />

      <Card>
        <CardBody className="flex flex-col gap-4">
          <p className="text-[13px] text-muted">{t('countLine', { from, to, total })}</p>

          {settings.display === 'list' ? (
            <DirectoryTable items={items} sort={settings.sort} direction={settings.direction} onSort={handleSort} />
          ) : (
            <DirectoryGrid items={items} />
          )}

          <DirectoryPagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </CardBody>
      </Card>
    </div>
  );
}
