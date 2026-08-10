import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../shared/database/prisma.service';
import { CurrentEmployeeService } from '../me/current-employee.service';
import { TimeOffService } from './time-off.service';

describe('TimeOffService', () => {
  let service: TimeOffService;
  let prisma: {
    leaveRequest: Record<string, jest.Mock>;
    leaveType: Record<string, jest.Mock>;
    leaveBalance: Record<string, jest.Mock>;
    publicHoliday: Record<string, jest.Mock>;
  };
  let currentEmployeeService: { findCurrentOrThrow: jest.Mock };

  const currentEmployee = {
    id: 'employee-1',
    fullName: 'Lev Shapiro',
    position: { name: 'Software Engineer' },
    avatarUrl: null,
  };

  beforeEach(async () => {
    prisma = {
      leaveRequest: {
        findMany: jest.fn(),
        create: jest.fn(),
      },
      leaveType: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
      leaveBalance: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      publicHoliday: {
        findMany: jest.fn(),
      },
    };
    currentEmployeeService = {
      findCurrentOrThrow: jest.fn().mockResolvedValue(currentEmployee),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TimeOffService,
        { provide: PrismaService, useValue: prisma },
        { provide: CurrentEmployeeService, useValue: currentEmployeeService },
      ],
    }).compile();

    service = module.get(TimeOffService);
  });

  describe('whosOut', () => {
    const sofia = {
      id: 'employee-sofia',
      fullName: 'Sofia Rossi',
      position: { name: 'Project Manager' },
      avatarUrl: null,
    };
    const daniel = {
      id: 'employee-daniel',
      fullName: 'Daniel Weber',
      position: { name: 'Backend Engineer' },
      avatarUrl: null,
    };
    const paidLeave = {
      id: 'leave-type-paid',
      slug: 'paid-leave',
      name: 'Paid leave',
      icon: 'plane',
      color: 'teal',
      display: 'AVAILABLE',
    };

    const requests = [
      {
        id: 'request-approved-spanning',
        status: 'APPROVED',
        startDate: new Date('2026-07-25'),
        endDate: new Date('2026-07-28'),
        employee: sofia,
        leaveType: paidLeave,
      },
      {
        id: 'request-pending-spanning',
        status: 'PENDING',
        startDate: new Date('2026-07-25'),
        endDate: new Date('2026-07-28'),
        employee: daniel,
        leaveType: paidLeave,
      },
      {
        id: 'request-approved-not-spanning',
        status: 'APPROVED',
        startDate: new Date('2026-08-01'),
        endDate: new Date('2026-08-05'),
        employee: daniel,
        leaveType: paidLeave,
      },
    ];

    const toTime = (value: unknown) =>
      new Date(value as string | Date).getTime();

    beforeEach(() => {
      prisma.leaveRequest.findMany.mockImplementation(
        (args: { where?: Record<string, unknown> }) => {
          const where = args?.where ?? {};
          return Promise.resolve(
            requests.filter((request) => {
              if (where.status && request.status !== where.status) {
                return false;
              }
              const startDateFilter = where.startDate as
                { lte?: unknown } | undefined;
              if (
                startDateFilter?.lte !== undefined &&
                request.startDate.getTime() > toTime(startDateFilter.lte)
              ) {
                return false;
              }
              const endDateFilter = where.endDate as
                { gte?: unknown } | undefined;
              if (
                endDateFilter?.gte !== undefined &&
                request.endDate.getTime() < toTime(endDateFilter.gte)
              ) {
                return false;
              }
              return true;
            }),
          );
        },
      );
    });

    it('returns only the approved request spanning the given date', async () => {
      const result = await service.whosOut('2026-07-26');

      expect(result).toHaveLength(1);
      expect(result[0].employee.id).toBe(sofia.id);
      expect(result[0].leaveType.id).toBe(paidLeave.id);
    });

    it('excludes pending requests and approved requests outside the date range', async () => {
      const result = await service.whosOut('2026-07-26');

      expect(result.some((entry) => entry.employee.id === daniel.id)).toBe(
        false,
      );
    });
  });

  describe('balances', () => {
    const paidLeave = {
      id: 'leave-type-paid',
      slug: 'paid-leave',
      name: 'Paid leave',
      icon: 'plane',
      color: 'teal',
      display: 'AVAILABLE',
      sortOrder: 1,
    };
    const unpaidLeave = {
      id: 'leave-type-unpaid',
      slug: 'unpaid-leave',
      name: 'Unpaid leave',
      icon: 'sun',
      color: 'orange',
      display: 'USED',
      sortOrder: 2,
    };
    const sickLeave = {
      id: 'leave-type-sick',
      slug: 'sick-leave',
      name: 'Sick leave',
      icon: 'cross',
      color: 'red',
      display: 'AVAILABLE',
      sortOrder: 3,
    };

    beforeEach(() => {
      prisma.leaveType.findMany.mockResolvedValue([
        paidLeave,
        unpaidLeave,
        sickLeave,
      ]);
      prisma.leaveBalance.findMany.mockResolvedValue([
        { leaveTypeId: paidLeave.id, availableDays: 7.84, usedDays: 0 },
        { leaveTypeId: sickLeave.id, availableDays: 5, usedDays: 0 },
      ]);
    });

    it('returns one entry per leave type ordered by sortOrder, defaulting missing rows to 0/0', async () => {
      const result = await service.balances(currentEmployee.id);

      expect(result).toHaveLength(3);
      expect(result.map((entry) => entry.leaveType.id)).toEqual([
        paidLeave.id,
        unpaidLeave.id,
        sickLeave.id,
      ]);
      expect(result[0]).toMatchObject({ availableDays: 7.84, usedDays: 0 });
      expect(result[1]).toMatchObject({ availableDays: 0, usedDays: 0 });
      expect(result[2]).toMatchObject({ availableDays: 5, usedDays: 0 });
      expect(currentEmployeeService.findCurrentOrThrow).toHaveBeenCalledWith(
        currentEmployee.id,
      );
    });
  });

  describe('createRequest', () => {
    const paidLeave = {
      id: 'leave-type-paid',
      slug: 'paid-leave',
      name: 'Paid leave',
      icon: 'plane',
      color: 'teal',
      display: 'AVAILABLE',
    };

    it('rejects when the end date is before the start date', async () => {
      prisma.leaveType.findUnique.mockResolvedValue(paidLeave);

      await expect(
        service.createRequest(currentEmployee.id, {
          leaveTypeId: paidLeave.id,
          startDate: '2026-08-05',
          endDate: '2026-08-01',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.leaveRequest.create).not.toHaveBeenCalled();
    });

    it('rejects when the leave type does not exist', async () => {
      prisma.leaveType.findUnique.mockResolvedValue(null);

      await expect(
        service.createRequest(currentEmployee.id, {
          leaveTypeId: 'missing-leave-type',
          startDate: '2026-08-01',
          endDate: '2026-08-05',
        }),
      ).rejects.toThrow(NotFoundException);

      expect(prisma.leaveRequest.create).not.toHaveBeenCalled();
    });

    const existingBalance = {
      id: 'balance-1',
      employeeId: currentEmployee.id,
      leaveTypeId: paidLeave.id,
      availableDays: 20,
      usedDays: 0,
    };

    beforeEach(() => {
      prisma.leaveType.findUnique.mockResolvedValue(paidLeave);
      prisma.leaveBalance.findFirst.mockResolvedValue(existingBalance);
      prisma.leaveBalance.findUnique.mockResolvedValue(existingBalance);
      prisma.leaveBalance.update.mockResolvedValue(existingBalance);
      prisma.publicHoliday.findMany.mockResolvedValue([]);
    });

    it('deducts the leave balance immediately for a pending request, counting only business days', async () => {
      const startDate = new Date('2026-08-03T00:00:00.000Z');
      const endDate = new Date('2026-08-07T00:00:00.000Z');
      prisma.leaveRequest.create.mockResolvedValue({
        id: 'request-1',
        status: 'PENDING',
        startDate,
        endDate,
      });

      await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2026-08-03',
        endDate: '2026-08-07',
      });

      // 2026-08-03 (Mon) through 2026-08-07 (Fri): 5 calendar days, no weekend in range.
      expect(prisma.leaveBalance.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            availableDays: 15,
            usedDays: 5,
          }) as Record<string, unknown>,
        }),
      );
    });

    it('excludes weekend days from the deducted business-day count', async () => {
      const startDate = new Date('2026-08-03T00:00:00.000Z');
      const endDate = new Date('2026-08-10T00:00:00.000Z');
      prisma.leaveRequest.create.mockResolvedValue({
        id: 'request-2',
        status: 'PENDING',
        startDate,
        endDate,
      });

      await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2026-08-03',
        endDate: '2026-08-10',
      });

      // 2026-08-03 (Mon) through 2026-08-10 (Mon): 8 calendar days, minus
      // Sat 2026-08-08 and Sun 2026-08-09 => 6 business days.
      expect(prisma.leaveBalance.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            availableDays: 14,
            usedDays: 6,
          }) as Record<string, unknown>,
        }),
      );
    });

    it('excludes Ukrainian public holidays from the deducted business-day count', async () => {
      prisma.publicHoliday.findMany.mockResolvedValue([
        {
          id: 'holiday-1',
          name: 'Test Holiday',
          date: new Date('2026-08-06T00:00:00.000Z'),
          country: 'Ukraine',
          locationId: null,
        },
      ]);
      const startDate = new Date('2026-08-03T00:00:00.000Z');
      const endDate = new Date('2026-08-07T00:00:00.000Z');
      prisma.leaveRequest.create.mockResolvedValue({
        id: 'request-3',
        status: 'PENDING',
        startDate,
        endDate,
      });

      await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2026-08-03',
        endDate: '2026-08-07',
      });

      // 2026-08-03 (Mon) through 2026-08-07 (Fri): 5 business days, minus
      // the Ukrainian public holiday on Thu 2026-08-06 => 4 business days.
      expect(prisma.leaveBalance.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            availableDays: 16,
            usedDays: 4,
          }) as Record<string, unknown>,
        }),
      );
    });

    it('deducts zero business days when the range is fully weekend', async () => {
      const startDate = new Date('2026-08-01T00:00:00.000Z');
      const endDate = new Date('2026-08-02T00:00:00.000Z');
      prisma.leaveRequest.create.mockResolvedValue({
        id: 'request-weekend-only',
        status: 'PENDING',
        startDate,
        endDate,
      });

      await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2026-08-01',
        endDate: '2026-08-02',
      });

      // 2026-08-01 (Sat) through 2026-08-02 (Sun): both weekend => 0 business days.
      expect(prisma.leaveBalance.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            availableDays: 20,
            usedDays: 0,
          }) as Record<string, unknown>,
        }),
      );
    });

    it('deducts a single day for a one-day weekday request', async () => {
      const startDate = new Date('2026-08-03T00:00:00.000Z');
      const endDate = new Date('2026-08-03T00:00:00.000Z');
      prisma.leaveRequest.create.mockResolvedValue({
        id: 'request-single-weekday',
        status: 'PENDING',
        startDate,
        endDate,
      });

      await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2026-08-03',
        endDate: '2026-08-03',
      });

      // 2026-08-03 is a Monday => 1 business day.
      expect(prisma.leaveBalance.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            availableDays: 19,
            usedDays: 1,
          }) as Record<string, unknown>,
        }),
      );
    });

    it('deducts zero days for a one-day weekend request', async () => {
      const startDate = new Date('2026-08-01T00:00:00.000Z');
      const endDate = new Date('2026-08-01T00:00:00.000Z');
      prisma.leaveRequest.create.mockResolvedValue({
        id: 'request-single-weekend',
        status: 'PENDING',
        startDate,
        endDate,
      });

      await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2026-08-01',
        endDate: '2026-08-01',
      });

      // 2026-08-01 is a Saturday => 0 business days.
      expect(prisma.leaveBalance.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            availableDays: 20,
            usedDays: 0,
          }) as Record<string, unknown>,
        }),
      );
    });

    it('does not double-exclude a Ukrainian holiday that falls on a weekend', async () => {
      prisma.publicHoliday.findMany.mockResolvedValue([
        {
          id: 'holiday-weekend',
          name: 'Weekend Holiday',
          date: new Date('2026-08-01T00:00:00.000Z'),
          country: 'Ukraine',
          locationId: null,
        },
      ]);
      const startDate = new Date('2026-07-31T00:00:00.000Z');
      const endDate = new Date('2026-08-03T00:00:00.000Z');
      prisma.leaveRequest.create.mockResolvedValue({
        id: 'request-holiday-on-weekend',
        status: 'PENDING',
        startDate,
        endDate,
      });

      await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2026-07-31',
        endDate: '2026-08-03',
      });

      // 2026-07-31 (Fri) through 2026-08-03 (Mon): Sat 08-01 is both a
      // weekend and a Ukrainian holiday, excluded only once => Fri + Mon
      // remain, so 2 business days.
      expect(prisma.leaveBalance.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            availableDays: 18,
            usedDays: 2,
          }) as Record<string, unknown>,
        }),
      );
    });

    it('does not exclude a holiday from a country other than Ukraine', async () => {
      prisma.publicHoliday.findMany.mockResolvedValue([
        {
          id: 'holiday-poland',
          name: 'Polish Holiday',
          date: new Date('2026-08-05T00:00:00.000Z'),
          country: 'Poland',
          locationId: null,
        },
      ]);
      const startDate = new Date('2026-08-03T00:00:00.000Z');
      const endDate = new Date('2026-08-07T00:00:00.000Z');
      prisma.leaveRequest.create.mockResolvedValue({
        id: 'request-non-ukraine-holiday',
        status: 'PENDING',
        startDate,
        endDate,
      });

      await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2026-08-03',
        endDate: '2026-08-07',
      });

      // 2026-08-03 (Mon) through 2026-08-07 (Fri): 5 business days, the
      // Polish holiday on 2026-08-05 is not Ukrainian so it stays counted.
      expect(prisma.leaveBalance.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            availableDays: 15,
            usedDays: 5,
          }) as Record<string, unknown>,
        }),
      );
    });

    it('creates the request without touching the balance when no balance row exists', async () => {
      prisma.leaveBalance.findFirst.mockResolvedValue(null);
      prisma.leaveBalance.findUnique.mockResolvedValue(null);
      const startDate = new Date('2026-08-03T00:00:00.000Z');
      const endDate = new Date('2026-08-03T00:00:00.000Z');
      prisma.leaveRequest.create.mockResolvedValue({
        id: 'request-no-balance',
        status: 'PENDING',
        startDate,
        endDate,
      });

      const result = await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2026-08-03',
        endDate: '2026-08-03',
      });

      expect(result.id).toBe('request-no-balance');
      expect(prisma.leaveRequest.create).toHaveBeenCalled();
      expect(prisma.leaveBalance.update).not.toHaveBeenCalled();
    });

    it('counts business days correctly across a month boundary', async () => {
      const startDate = new Date('2026-08-31T00:00:00.000Z');
      const endDate = new Date('2026-09-02T00:00:00.000Z');
      prisma.leaveRequest.create.mockResolvedValue({
        id: 'request-month-boundary',
        status: 'PENDING',
        startDate,
        endDate,
      });

      await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2026-08-31',
        endDate: '2026-09-02',
      });

      // 2026-08-31 (Mon), 2026-09-01 (Tue), 2026-09-02 (Wed): 3 business days.
      expect(prisma.leaveBalance.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            availableDays: 17,
            usedDays: 3,
          }) as Record<string, unknown>,
        }),
      );
    });

    it('counts a leap-year business day on 2028-02-29', async () => {
      const startDate = new Date('2028-02-29T00:00:00.000Z');
      const endDate = new Date('2028-02-29T00:00:00.000Z');
      prisma.leaveRequest.create.mockResolvedValue({
        id: 'request-leap-year',
        status: 'PENDING',
        startDate,
        endDate,
      });

      await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2028-02-29',
        endDate: '2028-02-29',
      });

      // 2028-02-29 is a Tuesday => 1 business day.
      expect(prisma.leaveBalance.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            availableDays: 19,
            usedDays: 1,
          }) as Record<string, unknown>,
        }),
      );
    });

    it('deducts the same business days regardless of the resulting request status', async () => {
      const startDate = new Date('2026-08-03T00:00:00.000Z');
      const endDate = new Date('2026-08-03T00:00:00.000Z');

      prisma.leaveRequest.create.mockResolvedValueOnce({
        id: 'request-approved',
        status: 'APPROVED',
        startDate,
        endDate,
      });
      await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2026-08-03',
        endDate: '2026-08-03',
      });
      expect(prisma.leaveBalance.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            availableDays: 19,
            usedDays: 1,
          }) as Record<string, unknown>,
        }),
      );

      prisma.leaveRequest.create.mockResolvedValueOnce({
        id: 'request-declined',
        status: 'DECLINED',
        startDate,
        endDate,
      });
      await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2026-08-03',
        endDate: '2026-08-03',
      });
      expect(prisma.leaveBalance.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            availableDays: 19,
            usedDays: 1,
          }) as Record<string, unknown>,
        }),
      );
    });

    it('scopes the public holiday lookup to the request date range', async () => {
      const startDate = new Date('2026-08-03T00:00:00.000Z');
      const endDate = new Date('2026-08-07T00:00:00.000Z');
      prisma.leaveRequest.create.mockResolvedValue({
        id: 'request-holiday-scope',
        status: 'PENDING',
        startDate,
        endDate,
      });

      await service.createRequest(currentEmployee.id, {
        leaveTypeId: paidLeave.id,
        startDate: '2026-08-03',
        endDate: '2026-08-07',
      });

      expect(prisma.publicHoliday.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            date: { gte: startDate, lte: endDate },
          }) as Record<string, unknown>,
        }),
      );
    });
  });
});
