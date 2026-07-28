'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { cn } from '@/shared/cn';

export type CalendarScope = 'company' | 'my';
export type CalendarTab = 'timeline' | 'calendar';

export interface CalendarPageHeaderProps {
  scope: CalendarScope;
  tab?: CalendarTab;
  action?: ReactNode;
}

export function CalendarPageHeader({ scope, tab, action }: CalendarPageHeaderProps) {
  const t = useTranslations('Calendar');

  return (
    <header data-testid="calendar-page-header" className="sticky top-0 z-10 border-b border-border bg-header px-5 py-3">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold text-ink">{t('title')}</h1>
        <div className="flex items-center gap-4">
          <div className="flex rounded border border-border bg-field p-0.5">
            <Link
              href="/calendar"
              prefetch={false}
              className={cn(
                'min-w-24 py-1 text-center text-xs',
                scope === 'company'
                  ? 'rounded-md border border-border bg-surface text-ink shadow-card'
                  : 'text-muted',
              )}
            >
              {t('scopeCompany')}
            </Link>
            <Link
              href="/calendar/my"
              prefetch={false}
              className={cn(
                'min-w-24 py-1 text-center text-xs',
                scope === 'my' ? 'rounded-md border border-border bg-surface text-ink shadow-card' : 'text-muted',
              )}
            >
              {t('scopeMy')}
            </Link>
          </div>
          {action}
        </div>
      </div>
      {scope === 'company' && (
        <div className="flex h-9 items-center border-b border-border">
          <Link
            href="/calendar"
            prefetch={false}
            className={cn(
              'border-b-[3px] px-[9px] pt-1 pb-2 font-medium',
              tab === 'timeline' ? 'border-b-primary text-ink' : 'border-b-transparent text-muted',
            )}
          >
            {t('tabTimeline')}
          </Link>
          <Link
            href="/calendar/events"
            prefetch={false}
            className={cn(
              'border-b-[3px] px-[9px] pt-1 pb-2 font-medium',
              tab === 'calendar' ? 'border-b-primary text-ink' : 'border-b-transparent text-muted',
            )}
          >
            {t('tabCalendar')}
          </Link>
        </div>
      )}
    </header>
  );
}
