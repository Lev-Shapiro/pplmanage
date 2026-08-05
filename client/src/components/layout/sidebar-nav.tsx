'use client';

import { useState, type MouseEvent } from 'react';
import { ChevronRight, PanelLeftClose, PanelLeftOpen, Settings } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { useIsAdmin } from '@/components/auth/use-is-admin';
import { Button } from '@/components/ui/button';
import { Popover } from '@/components/ui/popover';
import { cn } from '@/shared/cn';
import { useIsHydrated } from '@/shared/use-is-hydrated';
import { NAV_ITEMS, PEOPLE_SUBMENU_ITEMS, type NavItem } from './nav-items';
import { SidebarSearch } from './sidebar-search';
import { useSidebarCollapsed } from './use-sidebar-collapsed';

export interface SidebarNavProps {
  className?: string;
}

export function SidebarNav({ className }: SidebarNavProps) {
  const t = useTranslations('Nav');
  const tSidebar = useTranslations('Sidebar');
  const tSettings = useTranslations('Settings');
  const pathname = usePathname();
  const isHydrated = useIsHydrated();
  const isAdmin = useIsAdmin();
  const [isCollapsed, setIsCollapsed] = useSidebarCollapsed();
  const [isPeopleOpen, setIsPeopleOpen] = useState(false);
  const isSettingsActive = pathname === '/settings' || pathname.startsWith('/settings/');

  return (
    <nav
      data-testid="sidebar-nav-desktop"
      className={cn(
        'sticky top-[51px] hidden h-[calc(100vh-51px)] shrink-0 flex-col gap-1 overflow-y-auto border-r border-border bg-surface px-3 py-4 lg:flex',
        isCollapsed ? 'w-[56px] items-center' : 'w-[220px]',
        className,
      )}
    >
      {!isCollapsed && <SidebarSearch />}

      <div className="mt-1 flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const label = t(item.labelKey);

          if (item.labelKey === 'people') {
            return (
              <div
                key={item.href}
                className={cn(
                  'flex items-center gap-1 rounded-[4px]',
                  isActive ? 'bg-canvas' : 'hover:bg-canvas',
                )}
              >
                <PeopleNavLink
                  item={item}
                  label={label}
                  isActive={isActive}
                  isCollapsed={isCollapsed}
                  isOpen={isPeopleOpen}
                  onToggle={() => setIsPeopleOpen((value) => !value)}
                />
                {!isCollapsed && (
                  <Popover
                    open={isPeopleOpen}
                    onOpenChange={setIsPeopleOpen}
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon"
                        icon={ChevronRight}
                        aria-label={tSidebar('peopleSubmenuToggle')}
                        aria-haspopup="true"
                        aria-expanded={isPeopleOpen}
                        onClick={() => setIsPeopleOpen((value) => !value)}
                        disabled={!isHydrated}
                      />
                    }
                  >
                    {PEOPLE_SUBMENU_ITEMS.map((subItem) => (
                      <Link
                        key={subItem.href}
                        href={subItem.href}
                        prefetch={false}
                        onClick={() => setIsPeopleOpen(false)}
                        className="block px-3 py-2 text-sm font-medium text-ink hover:bg-canvas"
                      >
                        {t(subItem.labelKey)}
                      </Link>
                    ))}
                  </Popover>
                )}
              </div>
            );
          }

          return <SidebarNavLink key={item.href} item={item} label={label} isActive={isActive} isCollapsed={isCollapsed} />;
        })}
      </div>

      <div className={cn('flex items-center gap-1', isCollapsed && 'flex-col')}>
        {isAdmin && (
          <Link
            href="/settings"
            prefetch={false}
            className={cn(
              'flex items-center gap-[10px] rounded-[4px] px-2 py-1.5 text-sm hover:bg-canvas',
              isSettingsActive ? 'bg-canvas font-bold text-ink' : 'font-medium text-muted',
              isCollapsed ? 'justify-center px-0' : 'flex-1',
            )}
          >
            <Settings size={14} aria-hidden="true" className="text-primary" />
            <span className={cn(isCollapsed && 'sr-only')}>{tSettings('title')}</span>
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon"
          icon={isCollapsed ? PanelLeftOpen : PanelLeftClose}
          aria-label={isCollapsed ? tSidebar('expandSidebar') : tSidebar('collapseSidebar')}
          onClick={() => setIsCollapsed(!isCollapsed)}
          disabled={!isHydrated}
        />
      </div>
    </nav>
  );
}

interface SidebarNavLinkProps {
  item: NavItem;
  label: string;
  isActive: boolean;
  isCollapsed: boolean;
  className?: string;
}

function SidebarNavLink({ item, label, isActive, isCollapsed, className }: SidebarNavLinkProps) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      prefetch={false}
      className={cn(
        'flex items-center gap-[10px] rounded-[4px] px-2 py-1.5 text-sm hover:bg-canvas',
        isActive ? 'bg-canvas font-bold text-ink' : 'font-medium text-muted',
        isCollapsed && 'justify-center px-0',
        className,
      )}
    >
      <Icon size={14} aria-hidden="true" className={cn(isActive && 'text-primary')} />
      <span className={cn(isCollapsed && 'sr-only')}>{label}</span>
    </Link>
  );
}

interface PeopleNavLinkProps {
  item: NavItem;
  label: string;
  isActive: boolean;
  isCollapsed: boolean;
  isOpen: boolean;
  onToggle: () => void;
}

function PeopleNavLink({ item, label, isActive, isCollapsed, isOpen, onToggle }: PeopleNavLinkProps) {
  const Icon = item.icon;

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (isCollapsed) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onToggle();
  }

  return (
    <Link
      href={item.href}
      prefetch={false}
      onClick={handleClick}
      aria-haspopup={isCollapsed ? undefined : 'true'}
      aria-expanded={isCollapsed ? undefined : isOpen}
      className={cn(
        'flex flex-1 items-center gap-[10px] px-2 py-1.5 text-sm',
        isActive ? 'font-bold text-ink' : 'font-medium text-muted',
        isCollapsed && 'justify-center px-0',
      )}
    >
      <Icon size={14} aria-hidden="true" className={cn(isActive && 'text-primary')} />
      <span className={cn(isCollapsed && 'sr-only')}>{label}</span>
    </Link>
  );
}
