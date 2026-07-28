import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../shared/database/prisma.service';
import { CalendarService } from './calendar.service';

const utc = (value: string) => new Date(`${value}T00:00:00.000Z`);
const toTime = (value: unknown) => new Date(value as string | Date).getTime();

const paidLeave = {
  id: 'leave-type-paid',
  slug: 'paid-leave',
  name: 'Paid leave',
  icon: 'plane',
  color: 'teal',
  display: 'AVAILABLE',
  sortOrder: 1,
};

const sofia = {
  id: 'employee-sofia',
  fullName: 'Sofia Rossi',
  avatarUrl: null,
  position: { name: 'Project Manager' },
  locationId: 'location-kyiv',
};

const daniel = {
  id: 'employee-daniel',
  fullName: 'Daniel Weber',
  avatarUrl: null,
  position: { name: 'Backend Engineer' },
  locationId: 'location-kyiv',
};

type EmployeeFixture = typeof sofia;

interface LeaveRequestFixture {
  id: string;
  employeeId: string;
  status: string;
  startDate: Date;
  endDate: Date;
  leaveType: typeof paidLeave;
}

const matchesLeaveRequestsMarker = (
  employeeId: string,
  fixtures: LeaveRequestFixture[],
  some: Record<string, unknown>,
): boolean => {
  const statusIn = (some.status as { in: string[] }).in;
  const startDateLte = toTime((some.startDate as { lte: unknown }).lte);
  const endDateGte = toTime((some.endDate as { gte: unknown }).gte);
  const leaveTypeIdIn = (some.leaveTypeId as { in: string[] } | undefined)?.in;

  return fixtures.some((request) => {
    if (request.employeeId !== employeeId) {
      return false;
    }
    if (!statusIn.includes(request.status)) {
      return false;
    }
    if (request.startDate.getTime() > startDateLte) {
      return false;
    }
    if (request.endDate.getTime() < endDateGte) {
      return false;
    }
    if (leaveTypeIdIn && !leaveTypeIdIn.includes(request.leaveType.id)) {
      return false;
    }
    return true;
  });
};

const matchesMarkerCondition = (
  employee: EmployeeFixture,
  fixtures: LeaveRequestFixture[],
  condition: Record<string, unknown>,
): boolean => {
  if (condition.leaveRequests) {
    const some = (condition.leaveRequests as { some: Record<string, unknown> })
      .some;
    return matchesLeaveRequestsMarker(employee.id, fixtures, some);
  }
  if ('locationId' in condition) {
    if (condition.locationId === null) {
      return employee.locationId === null;
    }
    const inList = (condition.locationId as { in: string[] }).in;
    return inList.includes(employee.locationId);
  }
  return false;
};

const matchesEmployeeWhere = (
  employee: EmployeeFixture,
  fixtures: LeaveRequestFixture[],
  where: Record<string, unknown>,
): boolean => {
  const or = where.OR as Record<string, unknown>[] | undefined;
  if (!or) {
    return true;
  }
  return or.some((condition) =>
    matchesMarkerCondition(employee, fixtures, condition),
  );
};

describe('CalendarService', () => {
  let service: CalendarService;
  let prisma: {
    employee: Record<string, jest.Mock>;
    leaveRequest: Record<string, jest.Mock>;
    publicHoliday: Record<string, jest.Mock>;
  };
  let employeeFixtures: EmployeeFixture[];
  let leaveRequestFixtures: LeaveRequestFixture[];

  beforeEach(async () => {
    employeeFixtures = [sofia, daniel];
    leaveRequestFixtures = [];

    prisma = {
      employee: {
        findMany: jest.fn(),
        count: jest.fn(),
      },
      leaveRequest: { findMany: jest.fn() },
      publicHoliday: { findMany: jest.fn().mockResolvedValue([]) },
    };

    prisma.employee.findMany.mockImplementation(
      (args: {
        where?: Record<string, unknown>;
        skip?: number;
        take?: number;
      }) => {
        const where = args?.where ?? {};
        const matched = employeeFixtures.filter((employee) =>
          matchesEmployeeWhere(employee, leaveRequestFixtures, where),
        );
        const skip = args?.skip ?? 0;
        const take = args?.take ?? matched.length;
        return Promise.resolve(matched.slice(skip, skip + take));
      },
    );

    prisma.employee.count.mockImplementation(
      (args: { where?: Record<string, unknown> }) => {
        const where = args?.where ?? {};
        return Promise.resolve(
          employeeFixtures.filter((employee) =>
            matchesEmployeeWhere(employee, leaveRequestFixtures, where),
          ).length,
        );
      },
    );

    prisma.leaveRequest.findMany.mockImplementation(() =>
      Promise.resolve(leaveRequestFixtures),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CalendarService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get(CalendarService);
  });

  it('returns one day entry per day of the requested month', async () => {
    const result = await service.timeline({ month: '2026-07' });

    expect(result.month).toBe('2026-07');
    expect(result.days).toHaveLength(31);
    expect(result.days[0].weekday).toBe('Wed');
  });

  it('renders a leave request as one bar with a server-computed span', async () => {
    leaveRequestFixtures = [
      {
        id: 'request-1',
        employeeId: sofia.id,
        status: 'APPROVED',
        startDate: utc('2026-07-10'),
        endDate: utc('2026-07-12'),
        leaveType: paidLeave,
      },
    ];

    const result = await service.timeline({ month: '2026-07' });
    const row = result.rows.find((entry) => entry.employee.id === sofia.id)!;

    expect(row.leaveBars).toHaveLength(1);
    expect(row.leaveBars[0]).toMatchObject({
      leaveRequestId: 'request-1',
      status: 'APPROVED',
      startColumn: 10,
      span: 3,
      continuesBefore: false,
      continuesAfter: false,
    });
  });

  it('clips a request that spans the month boundary on both sides', async () => {
    leaveRequestFixtures = [
      {
        id: 'request-wide',
        employeeId: sofia.id,
        status: 'APPROVED',
        startDate: utc('2026-06-20'),
        endDate: utc('2026-08-05'),
        leaveType: paidLeave,
      },
    ];

    const result = await service.timeline({ month: '2026-07' });
    const row = result.rows.find((entry) => entry.employee.id === sofia.id)!;

    expect(row.leaveBars[0]).toMatchObject({
      startColumn: 1,
      span: 31,
      continuesBefore: true,
      continuesAfter: true,
    });
  });

  it('places holidays in the row of every employee at that location', async () => {
    prisma.publicHoliday.findMany.mockResolvedValue([
      {
        id: 'holiday-1',
        name: 'Constitution Day',
        date: utc('2026-07-15'),
        country: 'Ukraine',
        locationId: 'location-kyiv',
      },
    ]);

    const result = await service.timeline({ month: '2026-07' });

    expect(result.rows).toHaveLength(2);
    for (const row of result.rows) {
      expect(row.holidays).toEqual([
        { name: 'Constitution Day', date: '2026-07-15', column: 15 },
      ]);
    }
  });

  it('gives an employee no holiday when the holiday belongs to another location', async () => {
    prisma.employee.findMany.mockResolvedValue([
      sofia,
      { ...daniel, locationId: 'location-warsaw' },
    ]);
    prisma.publicHoliday.findMany.mockResolvedValue([
      {
        id: 'holiday-1',
        name: 'Constitution Day',
        date: utc('2026-07-15'),
        country: 'Ukraine',
        locationId: 'location-kyiv',
      },
    ]);

    const result = await service.timeline({
      month: '2026-07',
      showEmptyRows: true,
    });

    expect(
      result.rows.find((row) => row.employee.id === daniel.id)!.holidays,
    ).toEqual([]);
  });

  it('omits holidays when showPublicHolidays is false', async () => {
    prisma.publicHoliday.findMany.mockResolvedValue([
      {
        id: 'h',
        name: 'X',
        date: utc('2026-07-15'),
        country: 'Ukraine',
        locationId: 'location-kyiv',
      },
    ]);

    const result = await service.timeline({
      month: '2026-07',
      showPublicHolidays: false,
      showEmptyRows: true,
    });

    expect(result.rows.every((row) => row.holidays.length === 0)).toBe(true);
    expect(prisma.publicHoliday.findMany).not.toHaveBeenCalled();
  });

  it('omits leave bars when showLeaveRequests is false', async () => {
    const result = await service.timeline({
      month: '2026-07',
      showLeaveRequests: false,
      showEmptyRows: true,
    });

    expect(result.rows.every((row) => row.leaveBars.length === 0)).toBe(true);
    expect(prisma.leaveRequest.findMany).not.toHaveBeenCalled();
  });

  it('drops rows with no markers unless showEmptyRows is set', async () => {
    leaveRequestFixtures = [
      {
        id: 'request-1',
        employeeId: sofia.id,
        status: 'APPROVED',
        startDate: utc('2026-07-10'),
        endDate: utc('2026-07-10'),
        leaveType: paidLeave,
      },
    ];

    const withoutEmpty = await service.timeline({ month: '2026-07' });
    expect(withoutEmpty.rows.map((row) => row.employee.id)).toEqual([sofia.id]);

    const withEmpty = await service.timeline({
      month: '2026-07',
      showEmptyRows: true,
    });
    expect(withEmpty.rows).toHaveLength(2);
  });

  it('makes total describe exactly the rows returned when the page is not full', async () => {
    leaveRequestFixtures = [
      {
        id: 'request-1',
        employeeId: sofia.id,
        status: 'APPROVED',
        startDate: utc('2026-07-10'),
        endDate: utc('2026-07-10'),
        leaveType: paidLeave,
      },
    ];

    const result = await service.timeline({ month: '2026-07' });

    expect(result.rows.map((row) => row.employee.id)).toEqual([sofia.id]);
    expect(result.total).toBe(result.rows.length);
    expect(result.total).toBe(1);
  });

  it('sends no OR clause and returns every employee when showEmptyRows is true', async () => {
    const result = await service.timeline({
      month: '2026-07',
      showEmptyRows: true,
    });

    const [[{ where }]] = prisma.employee.findMany.mock.calls as unknown as [
      { where: Record<string, unknown> },
    ][];
    expect(where.OR).toBeUndefined();
    expect(result.rows).toHaveLength(2);
    expect(result.total).toBe(2);
  });

  it('returns an empty page without querying employees when no markers are requested', async () => {
    const result = await service.timeline({
      month: '2026-07',
      showLeaveRequests: false,
      showPublicHolidays: false,
    });

    expect(result.rows).toEqual([]);
    expect(result.total).toBe(0);
    expect(prisma.employee.findMany).not.toHaveBeenCalled();
  });

  it('counts and returns only employees at the holiday location when leave requests are hidden', async () => {
    employeeFixtures = [
      sofia,
      daniel,
      { ...daniel, id: 'employee-warsaw', locationId: 'location-warsaw' },
    ];
    prisma.publicHoliday.findMany.mockResolvedValue([
      {
        id: 'holiday-1',
        name: 'Constitution Day',
        date: utc('2026-07-15'),
        country: 'Ukraine',
        locationId: 'location-kyiv',
      },
    ]);

    const result = await service.timeline({
      month: '2026-07',
      showLeaveRequests: false,
      showPublicHolidays: true,
    });

    expect(result.rows.map((row) => row.employee.id).sort()).toEqual(
      [sofia.id, daniel.id].sort(),
    );
    expect(result.total).toBe(2);
  });

  it('defaults to the current month when none is given', async () => {
    const result = await service.timeline({});
    const now = new Date();
    const expected = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

    expect(result.month).toBe(expected);
  });

  it('reports pagination and passes skip/take to prisma', async () => {
    prisma.employee.count.mockResolvedValue(83);

    const result = await service.timeline({
      month: '2026-07',
      page: 2,
      showEmptyRows: true,
    });

    expect(result).toMatchObject({ total: 83, page: 2, perPage: 50 });
    expect(prisma.employee.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 50, take: 50 }),
    );
  });

  it('passes every filter into the prisma where clause', async () => {
    await service.timeline({
      month: '2026-07',
      q: 'sofia',
      employeeIds: ['e1'],
      positionIds: ['p1'],
      departmentIds: ['d1'],
      divisionIds: ['v1'],
      locationIds: ['l1'],
      teamIds: ['t1'],
      showEmptyRows: true,
    });

    expect(prisma.employee.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: { in: ['e1'] },
          positionId: { in: ['p1'] },
          departmentId: { in: ['d1'] },
          divisionId: { in: ['v1'] },
          locationId: { in: ['l1'] },
          teamId: { in: ['t1'] },
          fullName: { contains: 'sofia', mode: 'insensitive' },
        }) as Record<string, unknown>,
      }),
    );
  });

  it('filters leave requests by type and status', async () => {
    await service.timeline({
      month: '2026-07',
      leaveTypeIds: ['leave-type-paid'],
      statuses: ['PENDING'],
      showEmptyRows: true,
    });

    expect(prisma.leaveRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          leaveTypeId: { in: ['leave-type-paid'] },
          status: { in: ['PENDING'] },
        }) as Record<string, unknown>,
      }),
    );
  });

  it('excludes declined requests by default', async () => {
    await service.timeline({ month: '2026-07', showEmptyRows: true });

    expect(prisma.leaveRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: { in: ['PENDING', 'APPROVED'] },
        }) as Record<string, unknown>,
      }),
    );
  });
});
