'use client';

import { CalendarX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CalendarDayDto, CalendarRowDto } from '@/api/model';
import { Avatar } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/shared/cn';
import { TimelineHolidayMarker } from './timeline-holiday-marker';
import { TimelineLeaveBar } from './timeline-leave-bar';

export interface TimelineGridProps {
  days: CalendarDayDto[];
  rows: CalendarRowDto[];
  isLoading?: boolean;
}

const SKELETON_ROW_COUNT = 6;

export function TimelineGrid({ days, rows, isLoading }: TimelineGridProps) {
  const t = useTranslations('Calendar');

  return (
    <div className="rounded-card border border-border bg-surface shadow-card">
      <div className="overflow-x-auto">
        <table data-testid="calendar-timeline" className="w-full table-fixed border-collapse">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 w-[190px] bg-surface" />
              {days.map((day) => (
                <th key={day.date} className="w-[29px] pb-1 text-center align-bottom">
                  <div
                    className={cn(
                      'mx-auto flex w-fit flex-col items-center rounded px-1',
                      day.isToday && 'bg-today text-white',
                    )}
                  >
                    <span
                      className={cn(
                        'text-xs font-semibold',
                        day.isToday ? 'text-white' : day.isWeekend ? 'text-muted' : 'text-ink',
                      )}
                    >
                      {day.dayOfMonth}
                    </span>
                    <span className={cn('text-[8px]', day.isToday ? 'text-white' : 'text-muted')}>
                      {day.weekday}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
                  <tr key={index}>
                    <th className="sticky left-0 z-10 w-[190px] bg-surface px-3 text-left shadow-[inset_-1px_-1px_0_var(--color-border)]">
                      <div className="flex h-12 items-center gap-2">
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </th>
                    {days.map((day) => (
                      <td
                        key={day.date}
                        className={cn(
                          'h-12 shadow-[inset_-1px_-1px_0_var(--color-border)]',
                          day.isWeekend && 'bg-field',
                        )}
                      />
                    ))}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr key={row.employee.id}>
                    <th className="sticky left-0 z-10 w-[190px] bg-surface px-3 text-left shadow-[inset_-1px_-1px_0_var(--color-border)]">
                      <div className="flex items-center gap-2">
                        <Avatar name={row.employee.fullName} src={row.employee.avatarUrl} size={32} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">{row.employee.fullName}</p>
                          <p className="truncate text-xs text-muted">{row.employee.jobTitle}</p>
                        </div>
                      </div>
                    </th>
                    {days.map((day) => {
                      const holiday = row.holidays.find((entry) => entry.column === day.dayOfMonth);
                      const bar = row.leaveBars.find((entry) => entry.startColumn === day.dayOfMonth);

                      return (
                        <td
                          key={day.date}
                          className={cn(
                            'relative h-12 shadow-[inset_-1px_-1px_0_var(--color-border)]',
                            day.isWeekend && 'bg-field',
                          )}
                        >
                          {holiday && <TimelineHolidayMarker holiday={holiday} />}
                          {bar && <TimelineLeaveBar bar={bar} />}
                        </td>
                      );
                    })}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {!isLoading && rows.length === 0 && (
        <EmptyState icon={CalendarX} title={t('noResults')} className="border-t border-border" />
      )}
    </div>
  );
}
