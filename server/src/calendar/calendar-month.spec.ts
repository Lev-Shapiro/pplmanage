import { BadRequestException } from '@nestjs/common';
import {
  buildDays,
  buildMonthGridDates,
  monthRange,
  parseMonth,
  placeInterval,
} from './calendar-month';

const utc = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('parseMonth', () => {
  it('parses a valid month', () => {
    expect(parseMonth('2026-07')).toEqual({ year: 2026, monthIndex: 6 });
  });

  it.each(['2026-7', '2026-13', 'July', ''])('rejects %s', (value) => {
    expect(() => parseMonth(value)).toThrow(BadRequestException);
  });
});

describe('monthRange', () => {
  it('spans the whole month', () => {
    expect(monthRange('2026-07')).toEqual({
      start: utc('2026-07-01'),
      end: utc('2026-07-31'),
    });
  });

  it('handles a leap February', () => {
    expect(monthRange('2024-02').end).toEqual(utc('2024-02-29'));
  });
});

describe('buildDays', () => {
  it('produces one entry per day with weekday labels', () => {
    const days = buildDays('2026-07', utc('2026-07-27'));

    expect(days).toHaveLength(31);
    expect(days[0]).toEqual({
      date: '2026-07-01',
      dayOfMonth: 1,
      weekday: 'Wed',
      isWeekend: false,
      isToday: false,
    });
  });

  it('marks weekends and today', () => {
    const days = buildDays('2026-07', utc('2026-07-27'));

    expect(days[3].weekday).toBe('Sat');
    expect(days[3].isWeekend).toBe(true);
    expect(days[4].isWeekend).toBe(true);
    expect(days[26]).toMatchObject({ dayOfMonth: 27, isToday: true });
  });

  it('marks nothing as today when today is in another month', () => {
    const days = buildDays('2026-07', utc('2026-08-03'));

    expect(days.some((day) => day.isToday)).toBe(false);
  });
});

describe('placeInterval', () => {
  it('places a single-day interval', () => {
    expect(
      placeInterval(utc('2026-07-10'), utc('2026-07-10'), '2026-07'),
    ).toEqual({
      startColumn: 10,
      span: 1,
      continuesBefore: false,
      continuesAfter: false,
    });
  });

  it('places a multi-day interval inside the month', () => {
    expect(
      placeInterval(utc('2026-07-10'), utc('2026-07-12'), '2026-07'),
    ).toEqual({
      startColumn: 10,
      span: 3,
      continuesBefore: false,
      continuesAfter: false,
    });
  });

  it('clips an interval that starts before the month', () => {
    expect(
      placeInterval(utc('2026-06-28'), utc('2026-07-02'), '2026-07'),
    ).toEqual({
      startColumn: 1,
      span: 2,
      continuesBefore: true,
      continuesAfter: false,
    });
  });

  it('clips an interval that ends after the month', () => {
    expect(
      placeInterval(utc('2026-07-30'), utc('2026-08-04'), '2026-07'),
    ).toEqual({
      startColumn: 30,
      span: 2,
      continuesBefore: false,
      continuesAfter: true,
    });
  });

  it('clips an interval that swallows the whole month', () => {
    expect(
      placeInterval(utc('2026-06-01'), utc('2026-08-31'), '2026-07'),
    ).toEqual({
      startColumn: 1,
      span: 31,
      continuesBefore: true,
      continuesAfter: true,
    });
  });

  it('returns null for an interval outside the month', () => {
    expect(
      placeInterval(utc('2026-05-01'), utc('2026-05-03'), '2026-07'),
    ).toBeNull();
  });
});

describe('buildMonthGridDates', () => {
  it('returns 42 Monday-first dates covering the month', () => {
    const dates = buildMonthGridDates('2026-07');

    expect(dates).toHaveLength(42);
    expect(dates[0]).toBe('2026-06-29');
    expect(dates).toContain('2026-07-01');
    expect(dates).toContain('2026-07-31');
  });
});
