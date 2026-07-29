'use client';

import { useCallback, useSyncExternalStore } from 'react';

export interface OrgChartViewSettings {
  showAvatars: boolean;
  showPositions: boolean;
  showConnectors: boolean;
}

const STORAGE_KEY = 'people-org-chart-view-settings';

const DEFAULT_SETTINGS: OrgChartViewSettings = {
  showAvatars: true,
  showPositions: true,
  showConnectors: true,
};

function parseStoredSettings(raw: string | null): OrgChartViewSettings | null {
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<OrgChartViewSettings>;
    if (
      typeof parsed.showAvatars === 'boolean' &&
      typeof parsed.showPositions === 'boolean' &&
      typeof parsed.showConnectors === 'boolean'
    ) {
      return {
        showAvatars: parsed.showAvatars,
        showPositions: parsed.showPositions,
        showConnectors: parsed.showConnectors,
      };
    }
  } catch {
    return null;
  }

  return null;
}

let currentSettings: OrgChartViewSettings = DEFAULT_SETTINGS;
let hasReadStorage = false;
const listeners = new Set<() => void>();

function readSettings(): OrgChartViewSettings {
  if (!hasReadStorage && typeof window !== 'undefined') {
    currentSettings = parseStoredSettings(window.localStorage.getItem(STORAGE_KEY)) ?? DEFAULT_SETTINGS;
    hasReadStorage = true;
  }
  return currentSettings;
}

function writeSettings(next: OrgChartViewSettings) {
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

function getServerSnapshot(): OrgChartViewSettings {
  return DEFAULT_SETTINGS;
}

export function useOrgChartViewSettings() {
  const settings = useSyncExternalStore(subscribe, readSettings, getServerSnapshot);

  const toggle = useCallback((key: keyof OrgChartViewSettings) => {
    const current = readSettings();
    writeSettings({ ...current, [key]: !current[key] });
  }, []);

  return { settings, toggle };
}
