'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, Menu, Settings } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { useIsAdmin } from '@/components/auth/use-is-admin';
import { Button } from '@/components/ui/button';
import { useIsHydrated } from '@/shared/use-is-hydrated';
import { NAV_ITEMS, PEOPLE_SUBMENU_ITEMS } from './nav-items';
import { ThemeToggle } from './theme-toggle';

export function MobileNav() {
  const t = useTranslations('Nav');
  const tSidebar = useTranslations('Sidebar');
  const tSettings = useTranslations('Settings');
  const isHydrated = useIsHydrated();
  const isAdmin = useIsAdmin();
  const [isOpen, setIsOpen] = useState(false);
  const [isPeopleExpanded, setIsPeopleExpanded] = useState(false);

  return (
    <>
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface px-4 lg:hidden">
        {/* disabled pre-hydration: a click here would otherwise silently do nothing */}
        <Button
          variant="ghost"
          size="icon"
          icon={Menu}
          aria-label={t('menu')}
          onClick={() => setIsOpen(true)}
          disabled={!isHydrated}
        />
        <ThemeToggle />
      </header>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label={t('closeMenu')}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/50"
          />
          <nav
            data-testid="mobile-nav-drawer"
            className="relative z-10 flex w-64 flex-col gap-1 border-r border-border bg-surface px-3 py-4 shadow-card"
          >
            {NAV_ITEMS.map(({ href, labelKey, icon: Icon }) => {
              if (labelKey === 'people') {
                return (
                  <div key={href} className="flex flex-col gap-1">
                    <div className="flex items-center gap-1">
                      <Link
                        href={href}
                        prefetch={false}
                        onClick={() => setIsOpen(false)}
                        className="flex flex-1 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-ink hover:bg-canvas"
                      >
                        <Icon size={18} aria-hidden="true" />
                        {t(labelKey)}
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        icon={isPeopleExpanded ? ChevronDown : ChevronRight}
                        aria-label={tSidebar('peopleSubmenuToggle')}
                        onClick={() => setIsPeopleExpanded((value) => !value)}
                        disabled={!isHydrated}
                      />
                    </div>
                    {isPeopleExpanded && (
                      <div className="ml-9 flex flex-col gap-1">
                        {PEOPLE_SUBMENU_ITEMS.map((subItem) => (
                          <Link
                            key={subItem.href}
                            href={subItem.href}
                            prefetch={false}
                            onClick={() => setIsOpen(false)}
                            className="rounded-md px-3 py-2 text-sm font-medium text-ink hover:bg-canvas"
                          >
                            {t(subItem.labelKey)}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={href}
                  href={href}
                  prefetch={false}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-ink hover:bg-canvas"
                >
                  <Icon size={18} aria-hidden="true" />
                  {t(labelKey)}
                </Link>
              );
            })}

            {isAdmin && (
              <Link
                href="/settings"
                prefetch={false}
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-ink hover:bg-canvas"
              >
                <Settings size={18} aria-hidden="true" className="text-primary" />
                {tSettings('title')}
              </Link>
            )}
          </nav>
        </div>
      )}
    </>
  );
}
