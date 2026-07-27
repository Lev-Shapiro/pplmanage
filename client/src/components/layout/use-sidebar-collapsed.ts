'use client';

import { useCallback, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'gc-sidebar-collapsed';
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function getSnapshot() {
  return window.localStorage.getItem(STORAGE_KEY) === '1';
}

function getServerSnapshot() {
  return false;
}

export function useSidebarCollapsed() {
  const isCollapsed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setIsCollapsed = useCallback((value: boolean) => {
    window.localStorage.setItem(STORAGE_KEY, value ? '1' : '0');
    emitChange();
  }, []);

  return [isCollapsed, setIsCollapsed] as const;
}
