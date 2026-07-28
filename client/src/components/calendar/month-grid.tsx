'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { CalendarEventDayDto } from '@/api/model';
import { cn } from '@/shared/cn';
import { MonthDayChips } from './month-day-chips';

export interface MonthGridProps {
  days: CalendarEventDayDto[];
  onSelectDay: (date: string) => void;
}

const WEEK_LENGTH = 7;
const WEEKDAY_KEYS = [
  'weekdayMon',
  'weekdayTue',
  'weekdayWed',
  'weekdayThu',
  'weekdayFri',
  'weekdaySat',
  'weekdaySun',
] as const;

function formatDayLabel(date: string, locale: string): string {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(parsed);
}

function chunkIntoWeeks(days: CalendarEventDayDto[]): CalendarEventDayDto[][] {
  const weeks: CalendarEventDayDto[][] = [];
  for (let index = 0; index < days.length; index += WEEK_LENGTH) {
    weeks.push(days.slice(index, index + WEEK_LENGTH));
  }
  return weeks;
}

export function MonthGrid({ days, onSelectDay }: MonthGridProps) {
  const t = useTranslations('Calendar');
  const locale = useLocale();
  const weeks = chunkIntoWeeks(days);

  return (
    <table data-testid="calendar-month-grid" className="w-full table-fixed border-collapse">
      <thead>
        <tr>
          {WEEKDAY_KEYS.map((key) => (
            <th key={key} className="h-[35px] text-center font-semibold text-ink">
              {t(key)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week, weekIndex) => (
          <tr key={weekIndex}>
            {week.map((day) => (
              <td key={day.date} className="h-[110px] align-top p-2">
                {day.isCurrentMonth && (
                  <button
                    type="button"
                    data-testid="calendar-month-day"
                    onClick={() => onSelectDay(day.date)}
                    className="flex h-full w-full flex-col items-start justify-between rounded-md bg-surface p-2 text-left"
                  >
                    <span
                      className={cn(
                        'text-xs font-medium',
                        day.isToday ? 'rounded bg-primary px-1.5 text-ink' : 'text-ink',
                      )}
                    >
                      {formatDayLabel(day.date, locale)}
                    </span>
                    <MonthDayChips counts={day.counts} />
                  </button>
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
