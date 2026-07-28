import { Injectable } from '@nestjs/common';
import { toEmployeeDto } from '../employees/employee.mapper';
import { LeaveRequestStatus } from '../generated/prisma/enums';
import { PrismaService } from '../shared/database/prisma.service';
import { toLeaveTypeDto } from '../time-off/leave-type.mapper';
import {
  buildDays,
  formatUtcDate,
  monthRange,
  placeInterval,
} from './calendar-month';
import { CalendarHolidayMarkerDto } from './dto/calendar-holiday-marker.dto';
import { CalendarLeaveBarDto } from './dto/calendar-leave-bar.dto';
import { CalendarRowDto } from './dto/calendar-row.dto';
import { CalendarTimelineDto } from './dto/calendar-timeline.dto';
import { CalendarTimelineQueryDto } from './dto/calendar-timeline-query.dto';

const DEFAULT_PER_PAGE = 50;
const DEFAULT_STATUSES: LeaveRequestStatus[] = ['PENDING', 'APPROVED'];

@Injectable()
export class CalendarService {
  constructor(private readonly prisma: PrismaService) {}

  async timeline(
    query: CalendarTimelineQueryDto,
  ): Promise<CalendarTimelineDto> {
    const month = query.month ?? this.currentMonth();
    const page = query.page ?? 1;
    const perPage = query.perPage ?? DEFAULT_PER_PAGE;
    const showPublicHolidays = query.showPublicHolidays ?? true;
    const showLeaveRequests = query.showLeaveRequests ?? true;
    const { start, end } = monthRange(month);
    const statuses = this.resolveStatuses(query);

    const holidaysByLocation = showPublicHolidays
      ? await this.loadHolidays(start, end)
      : new Map<string | null, CalendarHolidayMarkerDto[]>();

    const where = this.buildEmployeeWhere(query);

    if (!query.showEmptyRows) {
      const markerConditions: Record<string, unknown>[] = [];

      if (showLeaveRequests) {
        markerConditions.push({
          leaveRequests: {
            some: this.buildLeaveOverlapWhere(query, statuses, start, end),
          },
        });
      }

      if (showPublicHolidays) {
        const locationIds = [...holidaysByLocation.keys()];
        const nonNullLocationIds = locationIds.filter(
          (locationId): locationId is string => locationId !== null,
        );
        if (nonNullLocationIds.length > 0) {
          markerConditions.push({ locationId: { in: nonNullLocationIds } });
        }
        if (locationIds.includes(null)) {
          markerConditions.push({ locationId: null });
        }
      }

      if (markerConditions.length === 0) {
        return {
          month,
          days: buildDays(month, new Date()),
          rows: [],
          total: 0,
          page,
          perPage,
        };
      }

      where.OR = markerConditions;
    }

    const [employees, total] = await Promise.all([
      this.prisma.employee.findMany({
        where,
        include: { position: true },
        orderBy: { fullName: 'asc' },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      this.prisma.employee.count({ where }),
    ]);

    const employeeIds = employees.map((employee) => employee.id);
    const leaveBarsByEmployee = showLeaveRequests
      ? await this.loadLeaveBars(
          employeeIds,
          month,
          start,
          end,
          statuses,
          query,
        )
      : new Map<string, CalendarLeaveBarDto[]>();

    const rows: CalendarRowDto[] = employees.map((employee) => ({
      employee: toEmployeeDto(employee),
      leaveBars: leaveBarsByEmployee.get(employee.id) ?? [],
      holidays: holidaysByLocation.get(employee.locationId) ?? [],
    }));

    return {
      month,
      days: buildDays(month, new Date()),
      rows,
      total,
      page,
      perPage,
    };
  }

  private buildEmployeeWhere(
    query: CalendarTimelineQueryDto,
  ): Record<string, unknown> {
    const where: Record<string, unknown> = {};
    const inClause = (values: string[] | undefined) =>
      values && values.length > 0 ? { in: values } : undefined;

    const filters: [string, string[] | undefined][] = [
      ['id', query.employeeIds],
      ['positionId', query.positionIds],
      ['departmentId', query.departmentIds],
      ['divisionId', query.divisionIds],
      ['locationId', query.locationIds],
      ['teamId', query.teamIds],
    ];

    for (const [key, values] of filters) {
      const clause = inClause(values);
      if (clause) {
        where[key] = clause;
      }
    }

    if (query.q) {
      where.fullName = { contains: query.q, mode: 'insensitive' };
    }

    return where;
  }

  private resolveStatuses(
    query: CalendarTimelineQueryDto,
  ): LeaveRequestStatus[] {
    return query.statuses && query.statuses.length > 0
      ? (query.statuses as LeaveRequestStatus[])
      : DEFAULT_STATUSES;
  }

  private buildLeaveOverlapWhere(
    query: CalendarTimelineQueryDto,
    statuses: LeaveRequestStatus[],
    start: Date,
    end: Date,
  ): Record<string, unknown> {
    return {
      status: { in: statuses },
      startDate: { lte: end },
      endDate: { gte: start },
      ...(query.leaveTypeIds && query.leaveTypeIds.length > 0
        ? { leaveTypeId: { in: query.leaveTypeIds } }
        : {}),
    };
  }

  private async loadLeaveBars(
    employeeIds: string[],
    month: string,
    start: Date,
    end: Date,
    statuses: LeaveRequestStatus[],
    query: CalendarTimelineQueryDto,
  ): Promise<Map<string, CalendarLeaveBarDto[]>> {
    const requests = await this.prisma.leaveRequest.findMany({
      where: {
        employeeId: { in: employeeIds },
        ...this.buildLeaveOverlapWhere(query, statuses, start, end),
      },
      include: { leaveType: true },
      orderBy: { startDate: 'asc' },
    });

    const byEmployee = new Map<string, CalendarLeaveBarDto[]>();

    for (const request of requests) {
      const placement = placeInterval(
        request.startDate,
        request.endDate,
        month,
      );
      if (!placement) {
        continue;
      }

      const bars = byEmployee.get(request.employeeId) ?? [];
      bars.push({
        leaveRequestId: request.id,
        leaveType: toLeaveTypeDto(request.leaveType),
        status: request.status as 'PENDING' | 'APPROVED',
        ...placement,
      });
      byEmployee.set(request.employeeId, bars);
    }

    return byEmployee;
  }

  private async loadHolidays(
    start: Date,
    end: Date,
  ): Promise<Map<string | null, CalendarHolidayMarkerDto[]>> {
    const holidays = await this.prisma.publicHoliday.findMany({
      where: { date: { gte: start, lte: end } },
      orderBy: { date: 'asc' },
    });

    const byLocation = new Map<string | null, CalendarHolidayMarkerDto[]>();

    for (const holiday of holidays) {
      const marker: CalendarHolidayMarkerDto = {
        name: holiday.name,
        date: formatUtcDate(holiday.date),
        column: holiday.date.getUTCDate(),
      };
      const markers = byLocation.get(holiday.locationId) ?? [];
      markers.push(marker);
      byLocation.set(holiday.locationId, markers);
    }

    return byLocation;
  }

  private currentMonth(): string {
    const now = new Date();
    return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  }
}
