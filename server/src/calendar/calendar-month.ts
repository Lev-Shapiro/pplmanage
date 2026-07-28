import { BadRequestException } from '@nestjs/common';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_GRID_DAYS = 42;

export interface CalendarDay {
  date: string;
  dayOfMonth: number;
  weekday: string;
  isWeekend: boolean;
  isToday: boolean;
}

export interface IntervalPlacement {
  startColumn: number;
  span: number;
  continuesBefore: boolean;
  continuesAfter: boolean;
}

export function parseMonth(month: string): {
  year: number;
  monthIndex: number;
} {
  const match = MONTH_PATTERN.exec(month ?? '');
  if (!match) {
    throw new BadRequestException('month must be formatted as YYYY-MM');
  }
  return { year: Number(match[1]), monthIndex: Number(match[2]) - 1 };
}

export function monthRange(month: string): { start: Date; end: Date } {
  const { year, monthIndex } = parseMonth(month);
  return {
    start: new Date(Date.UTC(year, monthIndex, 1)),
    end: new Date(Date.UTC(year, monthIndex + 1, 0)),
  };
}

export function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function buildDays(month: string, today: Date): CalendarDay[] {
  const { start, end } = monthRange(month);
  const todayIso = formatUtcDate(today);
  const days: CalendarDay[] = [];

  for (let day = 1; day <= end.getUTCDate(); day += 1) {
    const date = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), day),
    );
    const weekdayIndex = date.getUTCDay();
    days.push({
      date: formatUtcDate(date),
      dayOfMonth: day,
      weekday: WEEKDAY_LABELS[weekdayIndex],
      isWeekend: weekdayIndex === 0 || weekdayIndex === 6,
      isToday: formatUtcDate(date) === todayIso,
    });
  }

  return days;
}

export function placeInterval(
  startDate: Date,
  endDate: Date,
  month: string,
): IntervalPlacement | null {
  const { start, end } = monthRange(month);
  if (
    endDate.getTime() < start.getTime() ||
    startDate.getTime() > end.getTime()
  ) {
    return null;
  }

  const clippedStart =
    startDate.getTime() < start.getTime() ? start : startDate;
  const clippedEnd = endDate.getTime() > end.getTime() ? end : endDate;

  return {
    startColumn: clippedStart.getUTCDate(),
    span:
      Math.round((clippedEnd.getTime() - clippedStart.getTime()) / DAY_MS) + 1,
    continuesBefore: startDate.getTime() < start.getTime(),
    continuesAfter: endDate.getTime() > end.getTime(),
  };
}

export function buildMonthGridDates(month: string): string[] {
  const { start } = monthRange(month);
  const weekdayIndex = start.getUTCDay();
  const offsetToMonday = (weekdayIndex + 6) % 7;
  const gridStart = new Date(start.getTime() - offsetToMonday * DAY_MS);

  return Array.from({ length: MONTH_GRID_DAYS }, (_, index) =>
    formatUtcDate(new Date(gridStart.getTime() + index * DAY_MS)),
  );
}
