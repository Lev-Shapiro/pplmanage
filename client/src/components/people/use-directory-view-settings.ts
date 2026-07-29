'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { PeopleControllerDirectoryDirection, PeopleControllerDirectorySort } from '@/api/model';

export type DirectoryDisplay = 'list' | 'grid';

export interface DirectoryViewSettings {
  display: DirectoryDisplay;
  sort: PeopleControllerDirectorySort;
  direction: PeopleControllerDirectoryDirection;
}

const STORAGE_KEY = 'people-directory-view-settings';

const DEFAULT_SETTINGS: DirectoryViewSettings = {
  display: 'list',
  sort: PeopleControllerDirectorySort.fullName,
  direction: PeopleControllerDirectoryDirection.asc,
};

const SORT_VALUES = new Set<string>(Object.values(PeopleControllerDirectorySort));
const DIRECTION_VALUES = new Set<string>(Object.values(PeopleControllerDirectoryDirection));

function parseStoredSettings(raw: string | null): DirectoryViewSettings | null {
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<DirectoryViewSettings>;
    if (
      (parsed.display === 'list' || parsed.display === 'grid') &&
      typeof parsed.sort === 'string' &&
      SORT_VALUES.has(parsed.sort) &&
      typeof parsed.direction === 'string' &&
      DIRECTION_VALUES.has(parsed.direction)
    ) {
      return {
        display: parsed.display,
        sort: parsed.sort as PeopleControllerDirectorySort,
        direction: parsed.direction as PeopleControllerDirectoryDirection,
      };
    }
  } catch {
    return null;
  }

  return null;
}

let currentSettings: DirectoryViewSettings = DEFAULT_SETTINGS;
let hasReadStorage = false;
const listeners = new Set<() => void>();

function readSettings(): DirectoryViewSettings {
  if (!hasReadStorage && typeof window !== 'undefined') {
    currentSettings = parseStoredSettings(window.localStorage.getItem(STORAGE_KEY)) ?? DEFAULT_SETTINGS;
    hasReadStorage = true;
  }
  return currentSettings;
}

function writeSettings(next: DirectoryViewSettings) {
  currentSettings = next;
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getServerSnapshot(): DirectoryViewSettings {
  return DEFAULT_SETTINGS;
}

export function useDirectoryViewSettings() {
  const settings = useSyncExternalStore(subscribe, readSettings, getServerSnapshot);

  const setDisplay = useCallback((display: DirectoryDisplay) => {
    writeSettings({ ...readSettings(), display });
  }, []);

  const setSort = useCallback((sort: PeopleControllerDirectorySort) => {
    writeSettings({ ...readSettings(), sort });
  }, []);

  const toggleDirection = useCallback(() => {
    const current = readSettings();
    writeSettings({ ...current, direction: current.direction === 'asc' ? 'desc' : 'asc' });
  }, []);

  return { settings, setDisplay, setSort, toggleDirection };
}
