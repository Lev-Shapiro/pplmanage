'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Bell, ChevronDown, DoorOpen, Lightbulb, LogOut, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { useAuthControllerSignOut } from '@/api/auth/auth';
import { useMeControllerGetMe } from '@/api/me/me';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Popover } from '@/components/ui/popover';
import { useRequestTimeOff } from '@/components/time-off/request-time-off-dialog';
import { useIsHydrated } from '@/shared/use-is-hydrated';
import { ThemeToggle } from './theme-toggle';

const QUICK_ADD_ITEMS = [
  { key: 'quickAddRequestTimeOff', icon: DoorOpen, href: null },
  { key: 'quickAddTask', icon: Plus, href: '/tasks' },
  { key: 'quickAddSuggestion', icon: Lightbulb, href: '/requests' },
] as const;

export function TopNavbar() {
  const t = useTranslations('Navbar');
  const tAuth = useTranslations('Auth');
  const router = useRouter();
  const queryClient = useQueryClient();
  const isHydrated = useIsHydrated();
  const { openRequestTimeOff } = useRequestTimeOff();
  const signOut = useAuthControllerSignOut();

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const meQuery = useMeControllerGetMe();
  const me = meQuery.data?.data;
  const fullName = me?.fullName ?? '';
  const firstName = fullName.split(' ')[0] ?? '';

  return (
    <header className="sticky top-0 z-40 hidden h-[51px] shrink-0 items-center justify-between border-b border-border bg-surface pr-4 lg:flex">
      <div className="flex w-[220px] shrink-0 items-center gap-2 px-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-[13px] font-bold text-ink">
          GC
        </span>
        <span className="text-sm font-semibold text-ink">{t('brandName')}</span>
      </div>

      <div className="flex items-center gap-2">
        <Popover
          align="end"
          open={quickAddOpen}
          onOpenChange={setQuickAddOpen}
          trigger={
            <Button
              variant="secondary"
              icon={Plus}
              onClick={() => setQuickAddOpen((value) => !value)}
              disabled={!isHydrated}
            >
              {t('quickAdd')}
            </Button>
          }
        >
          <div className="min-w-[160px] py-2">
            {QUICK_ADD_ITEMS.map(({ key, icon: ItemIcon, href }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setQuickAddOpen(false);
                  if (href) {
                    router.push(href);
                    return;
                  }
                  openRequestTimeOff();
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm font-medium text-ink hover:bg-canvas"
              >
                <ItemIcon size={14} aria-hidden="true" className="text-muted" />
                {t(key)}
              </button>
            ))}
          </div>
        </Popover>

        <ThemeToggle />

        <Popover
          align="end"
          open={notificationsOpen}
          onOpenChange={setNotificationsOpen}
          trigger={
            <Button
              variant="ghost"
              size="icon"
              icon={Bell}
              aria-label={t('notifications')}
              onClick={() => setNotificationsOpen((value) => !value)}
              disabled={!isHydrated}
            />
          }
        >
          <EmptyState
            icon={Bell}
            title={t('notificationsEmptyTitle')}
            description={t('notificationsEmptyDescription')}
            className="w-72"
          />
        </Popover>

        <Popover
          align="end"
          open={profileOpen}
          onOpenChange={setProfileOpen}
          trigger={
            <Button
              variant="ghost"
              onClick={() => setProfileOpen((value) => !value)}
              disabled={!isHydrated}
              className="gap-2 px-2"
            >
              <Avatar name={fullName} src={me?.avatarUrl} size={28} />
              <span className="text-sm font-medium text-ink">{firstName}</span>
              <ChevronDown size={16} aria-hidden="true" className="text-muted" />
            </Button>
          }
        >
          <div className="flex flex-col">
            <div className="flex flex-col gap-0.5 px-3 py-3">
              <span className="text-sm font-semibold text-ink">{fullName}</span>
              <span className="text-[12px] text-muted">{me?.jobTitle ?? ''}</span>
            </div>
            <div className="border-t border-border py-2">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  signOut.mutate(undefined, {
                    onSettled: () => {
                      queryClient.clear();
                      window.location.replace('/auth/sign-in');
                    },
                  });
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm font-medium text-ink hover:bg-canvas"
              >
                <LogOut size={14} aria-hidden="true" className="text-muted" />
                {tAuth('signOut')}
              </button>
            </div>
          </div>
        </Popover>
      </div>
    </header>
  );
}
