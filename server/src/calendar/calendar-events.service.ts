import { Injectable } from '@nestjs/common';
import { toEmployeeDto } from '../employees/employee.mapper';
import { CurrentEmployeeService } from '../me/current-employee.service';
import { PrismaService } from '../shared/database/prisma.service';
import {
  buildMonthGridDates,
  formatUtcDate,
  monthRange,
} from './calendar-month';
import { CalendarAnniversaryDto } from './dto/calendar-anniversary.dto';
import { CalendarDayDetailDto } from './dto/calendar-day-detail.dto';
import { CalendarDayEntryDto } from './dto/calendar-day-entry.dto';
import { CalendarEventCountsDto } from './dto/calendar-event-counts.dto';
import { CalendarEventDayDto } from './dto/calendar-event-day.dto';
import { CalendarEventsMonthDto } from './dto/calendar-events-month.dto';

export interface CalendarEventFilter {
  type?: 'birthdays' | 'anniversaries' | 'custom' | 'holidays';
  teamIds?: string[];
  positionIds?: string[];
  departmentIds?: string[];
  divisionIds?: string[];
  locationIds?: string[];
}

@Injectable()
export class CalendarEventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly currentEmployeeService: CurrentEmployeeService,
  ) {}

  async month(
    month: string | undefined,
    filter: CalendarEventFilter,
  ): Promise<CalendarEventsMonthDto> {
    return this.buildMonth(
      month ?? this.currentMonth(),
      this.buildEmployeeWhere(filter),
      filter.type,
    );
  }

  async myMonth(
    employeeId: string,
    month: string | undefined,
  ): Promise<CalendarEventsMonthDto> {
    const employee =
      await this.currentEmployeeService.findCurrentOrThrow(employeeId);
    return this.buildMonth(
      month ?? this.currentMonth(),
      { id: employee.id },
      undefined,
    );
  }

  async day(date: string): Promise<CalendarDayDetailDto> {
    const monthDay = date.slice(5);
    const gridYear = Number(date.slice(0, 4));
    const { start, end } = monthRange(date.slice(0, 7));

    const [employees, holidays, events] = await Promise.all([
      this.prisma.employee.findMany({ include: { position: true } }),
      this.prisma.publicHoliday.findMany({
        where: { date: { gte: start, lte: end } },
      }),
      this.prisma.companyEvent.findMany({
        where: { date: { gte: start, lte: end } },
      }),
    ]);

    const holidaysAndEvents: CalendarDayEntryDto[] = [
      ...holidays
        .filter((holiday) => formatUtcDate(holiday.date) === date)
        .map((holiday) => ({
          kind: 'HOLIDAY' as const,
          title: holiday.name,
          country: holiday.country,
          allDay: true,
        })),
      ...events
        .filter((event) => formatUtcDate(event.date) === date)
        .map((event) => ({
          kind: 'EVENT' as const,
          title: event.title,
          country: null,
          allDay: true,
        })),
    ];

    const birthdays = employees
      .filter((employee) => this.monthDay(employee.birthDate) === monthDay)
      .map((employee) => toEmployeeDto(employee));

    const anniversaries: CalendarAnniversaryDto[] = employees
      .filter((employee) => this.monthDay(employee.hireDate) === monthDay)
      .map((employee) => ({
        employee: toEmployeeDto(employee),
        years: gridYear - employee.hireDate.getUTCFullYear(),
      }))
      .filter((entry) => entry.years !== 0);

    return { date, holidaysAndEvents, birthdays, anniversaries };
  }

  private async buildMonth(
    month: string,
    employeeWhere: Record<string, unknown>,
    type: CalendarEventFilter['type'],
  ): Promise<CalendarEventsMonthDto> {
    const dates = buildMonthGridDates(month);
    const gridStart = new Date(`${dates[0]}T00:00:00.000Z`);
    const gridEnd = new Date(`${dates[dates.length - 1]}T00:00:00.000Z`);

    const includeBirthdays = !type || type === 'birthdays';
    const includeAnniversaries = !type || type === 'anniversaries';
    const includeHolidays = !type || type === 'holidays';
    const includeEvents = !type || type === 'custom';

    const employees =
      includeBirthdays || includeAnniversaries
        ? await this.prisma.employee.findMany({ where: employeeWhere })
        : [];
    const holidays = includeHolidays
      ? await this.prisma.publicHoliday.findMany({
          where: { date: { gte: gridStart, lte: gridEnd } },
        })
      : [];
    const events = includeEvents
      ? await this.prisma.companyEvent.findMany({
          where: { date: { gte: gridStart, lte: gridEnd } },
        })
      : [];

    const todayIso = formatUtcDate(new Date());

    const days: CalendarEventDayDto[] = dates.map((date) => {
      const monthDay = date.slice(5);
      const gridYear = Number(date.slice(0, 4));

      const counts: CalendarEventCountsDto = {
        birthdays: includeBirthdays
          ? employees.filter(
              (employee) => this.monthDay(employee.birthDate) === monthDay,
            ).length
          : 0,
        anniversaries: includeAnniversaries
          ? employees.filter(
              (employee) =>
                this.monthDay(employee.hireDate) === monthDay &&
                gridYear - employee.hireDate.getUTCFullYear() !== 0,
            ).length
          : 0,
        holidays: includeHolidays
          ? holidays.filter((holiday) => formatUtcDate(holiday.date) === date)
              .length
          : 0,
        events: includeEvents
          ? events.filter((event) => formatUtcDate(event.date) === date).length
          : 0,
      };

      return {
        date,
        isCurrentMonth: date.slice(0, 7) === month,
        isToday: date === todayIso,
        counts,
      };
    });

    return { month, days };
  }

  private buildEmployeeWhere(
    filter: CalendarEventFilter,
  ): Record<string, unknown> {
    const where: Record<string, unknown> = {};
    const inClause = (values: string[] | undefined) =>
      values && values.length > 0 ? { in: values } : undefined;

    const filters: [string, string[] | undefined][] = [
      ['teamId', filter.teamIds],
      ['positionId', filter.positionIds],
      ['departmentId', filter.departmentIds],
      ['divisionId', filter.divisionIds],
      ['locationId', filter.locationIds],
    ];

    for (const [key, values] of filters) {
      const clause = inClause(values);
      if (clause) {
        where[key] = clause;
      }
    }

    return where;
  }

  private monthDay(date: Date | null): string | null {
    return date ? formatUtcDate(date).slice(5) : null;
  }

  private currentMonth(): string {
    const now = new Date();
    return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  }
}
