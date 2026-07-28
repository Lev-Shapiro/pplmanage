'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { usePathname } from '@/i18n/navigation';

export type CalendarFilterKey =
  | 'employeeIds'
  | 'positionIds'
  | 'departmentIds'
  | 'divisionIds'
  | 'locationIds'
  | 'teamIds'
  | 'leaveTypeIds'
  | 'statuses';

export type CalendarSettingKey = 'showEmptyRows' | 'showPublicHolidays' | 'showLeaveRequests';

export type CalendarFilterState = Record<CalendarFilterKey, string[]>;
export type CalendarSettingState = Record<CalendarSettingKey, boolean>;

const FILTER_KEYS: CalendarFilterKey[] = [
  'employeeIds',
  'positionIds',
  'departmentIds',
  'divisionIds',
  'locationIds',
  'teamIds',
  'leaveTypeIds',
  'statuses',
];

const SETTING_DEFAULTS: CalendarSettingState = {
  showEmptyRows: false,
  showPublicHolidays: true,
  showLeaveRequests: true,
};

function currentMonth(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('popstate', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('popstate', listener);
  };
}

function getSnapshot() {
  return window.location.search;
}

function getServerSnapshot() {
  return '';
}

export interface CalendarQueryState {
  month: string;
  setMonth: (month: string) => void;
  resetMonth: () => void;
  filters: CalendarFilterState;
  toggleFilter: (key: CalendarFilterKey, value: string) => void;
  clearFilters: () => void;
  settings: CalendarSettingState;
  toggleSetting: (key: CalendarSettingKey) => void;
  search: string;
  setSearch: (search: string) => void;
  page: number;
  setPage: (page: number) => void;
  eventType: string;
  setEventType: (eventType: string) => void;
}

export function useCalendarQueryState(): CalendarQueryState {
  const pathname = usePathname();
  const queryString = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const searchParams = useMemo(() => new URLSearchParams(queryString), [queryString]);

  const month = searchParams.get('month') ?? currentMonth();
  const search = searchParams.get('q') ?? '';
  const page = Number(searchParams.get('page') ?? '1') || 1;
  const eventType = searchParams.get('type') ?? '';

  const filters = useMemo(() => {
    const result = {} as CalendarFilterState;
    for (const key of FILTER_KEYS) {
      const raw = searchParams.get(key);
      result[key] = raw ? raw.split(',').filter(Boolean) : [];
    }
    return result;
  }, [searchParams]);

  const settings = useMemo(() => {
    const result = {} as CalendarSettingState;
    for (const key of Object.keys(SETTING_DEFAULTS) as CalendarSettingKey[]) {
      const raw = searchParams.get(key);
      result[key] = raw === null ? SETTING_DEFAULTS[key] : raw === 'true';
    }
    return result;
  }, [searchParams]);

  const replace = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(window.location.search);
      mutate(params);
      const query = params.toString();
      const nextUrl = query.length > 0 ? `${pathname}?${query}` : pathname;
      window.history.replaceState(null, '', nextUrl);
      emitChange();
    },
    [pathname],
  );

  const setMonth = useCallback(
    (value: string) => {
      replace((params) => params.set('month', value));
    },
    [replace],
  );

  const resetMonth = useCallback(() => {
    replace((params) => params.delete('month'));
  }, [replace]);

  const toggleFilter = useCallback(
    (key: CalendarFilterKey, value: string) => {
      replace((params) => {
        const current = (params.get(key) ?? '').split(',').filter(Boolean);
        const next = current.includes(value)
          ? current.filter((entry) => entry !== value)
          : [...current, value];

        if (next.length > 0) {
          params.set(key, next.join(','));
        } else {
          params.delete(key);
        }
        params.set('page', '1');
      });
    },
    [replace],
  );

  const clearFilters = useCallback(() => {
    replace((params) => {
      for (const key of FILTER_KEYS) {
        params.delete(key);
      }
      params.set('page', '1');
    });
  }, [replace]);

  const toggleSetting = useCallback(
    (key: CalendarSettingKey) => {
      replace((params) => {
        const current = params.get(key);
        const value = current === null ? SETTING_DEFAULTS[key] : current === 'true';
        params.set(key, String(!value));
        params.set('page', '1');
      });
    },
    [replace],
  );

  const setSearch = useCallback(
    (value: string) => {
      replace((params) => {
        if (value.length > 0) {
          params.set('q', value);
        } else {
          params.delete('q');
        }
        params.set('page', '1');
      });
    },
    [replace],
  );

  const setPage = useCallback(
    (value: number) => {
      replace((params) => params.set('page', String(value)));
    },
    [replace],
  );

  const setEventType = useCallback(
    (value: string) => {
      replace((params) => {
        if (value.length > 0) {
          params.set('type', value);
        } else {
          params.delete('type');
        }
      });
    },
    [replace],
  );

  return {
    month,
    setMonth,
    resetMonth,
    filters,
    toggleFilter,
    clearFilters,
    settings,
    toggleSetting,
    search,
    setSearch,
    page,
    setPage,
    eventType,
    setEventType,
  };
}
