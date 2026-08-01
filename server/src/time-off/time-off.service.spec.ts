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
  });
});
