import { Injectable } from '@nestjs/common';
import {
  CalendarEventFilter,
  CalendarEventsService,
} from './calendar-events.service';
import { buildDays, formatUtcDate } from './calendar-month';
import { CalendarDayDetailDto } from './dto/calendar-day-detail.dto';

const MONTHS_BEFORE_TODAY = 6;
const MONTHS_AFTER_TODAY = 6;

interface CalendarIcalEntry {
  uid: string;
  date: string;
  summary: string;
}

@Injectable()
export class CalendarIcalService {
  constructor(private readonly eventsService: CalendarEventsService) {}

  async feed(filter: CalendarEventFilter): Promise<string> {
    const entries: CalendarIcalEntry[] = [];

    for (const month of this.windowMonths(new Date())) {
      const dates = buildDays(month, new Date()).map((day) => day.date);
      for (const date of dates) {
        const detail = await this.eventsService.day(date);
        entries.push(...this.entriesForDate(date, detail, filter.type));
      }
    }

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Globalcloud//Calendar//EN',
      ...entries.flatMap((entry) => this.toVevent(entry)),
      'END:VCALENDAR',
    ];

    return lines.join('\r\n');
  }

  private entriesForDate(
    date: string,
    detail: CalendarDayDetailDto,
    type: CalendarEventFilter['type'],
  ): CalendarIcalEntry[] {
    const includeHolidays = !type || type === 'holidays';
    const includeEvents = !type || type === 'custom';
    const includeBirthdays = !type || type === 'birthdays';
    const includeAnniversaries = !type || type === 'anniversaries';
    const entries: CalendarIcalEntry[] = [];

    detail.holidaysAndEvents.forEach((entry, index) => {
      if (entry.kind === 'HOLIDAY' && includeHolidays) {
        entries.push({
          uid: `holiday-${date}-${index}`,
          date,
          summary: entry.title,
        });
      }
      if (entry.kind === 'EVENT' && includeEvents) {
        entries.push({
          uid: `event-${date}-${index}`,
          date,
          summary: entry.title,
        });
      }
    });

    if (includeBirthdays) {
      for (const employee of detail.birthdays) {
        entries.push({
          uid: `birthday-${date}-${employee.id}`,
          date,
          summary: `${employee.fullName}'s birthday`,
        });
      }
    }

    if (includeAnniversaries) {
      for (const anniversary of detail.anniversaries) {
        entries.push({
          uid: `anniversary-${date}-${anniversary.employee.id}`,
          date,
          summary: `${anniversary.employee.fullName} — ${anniversary.years}-year anniversary`,
        });
      }
    }

    return entries;
  }

  private toVevent(entry: CalendarIcalEntry): string[] {
    return [
      'BEGIN:VEVENT',
      `UID:${entry.uid}`,
      `DTSTART;VALUE=DATE:${this.toIcalDate(entry.date)}`,
      `DTEND;VALUE=DATE:${this.toIcalDate(this.nextDay(entry.date))}`,
      `SUMMARY:${entry.summary}`,
      'END:VEVENT',
    ];
  }

  private toIcalDate(date: string): string {
    return date.replace(/-/g, '');
  }

  private nextDay(date: string): string {
    const next = new Date(`${date}T00:00:00.000Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    return formatUtcDate(next);
  }

  private windowMonths(today: Date): string[] {
    const months: string[] = [];
    for (
      let offset = -MONTHS_BEFORE_TODAY;
      offset < MONTHS_AFTER_TODAY;
      offset += 1
    ) {
      const date = new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + offset, 1),
      );
      months.push(
        `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`,
      );
    }
    return months;
  }
}
