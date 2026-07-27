'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { useIsHydrated } from '@/shared/use-is-hydrated';
import { THEME_COOKIE, type Theme } from './theme-storage';


const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function getServerSnapshot(): Theme {
  return 'light';
}

function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
  listeners.forEach((listener) => listener());
}

export function ThemeToggle() {
  const t = useTranslations('Navbar');
  const isHydrated = useIsHydrated();
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggle = useCallback(() => {
    setTheme(getSnapshot() === 'dark' ? 'light' : 'dark');
  }, []);

  return (
    <Button
      variant="ghost"
      size="icon"
      icon={theme === 'dark' ? Sun : Moon}
      aria-label={theme === 'dark' ? t('switchToLight') : t('switchToDark')}
      onClick={toggle}
      disabled={!isHydrated}
    />
  );
}
