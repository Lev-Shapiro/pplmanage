import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../shared/database/prisma.service';
import { CalendarFiltersService } from './calendar-filters.service';

describe('CalendarFiltersService', () => {
  let service: CalendarFiltersService;
  let prisma: {
    employee: Record<string, jest.Mock>;
    position: Record<string, jest.Mock>;
    department: Record<string, jest.Mock>;
    division: Record<string, jest.Mock>;
    location: Record<string, jest.Mock>;
    team: Record<string, jest.Mock>;
    leaveType: Record<string, jest.Mock>;
  };

  beforeEach(async () => {
    prisma = {
      employee: { findMany: jest.fn().mockResolvedValue([]) },
      position: { findMany: jest.fn().mockResolvedValue([]) },
      department: { findMany: jest.fn().mockResolvedValue([]) },
      division: { findMany: jest.fn().mockResolvedValue([]) },
      location: { findMany: jest.fn().mockResolvedValue([]) },
      team: { findMany: jest.fn().mockResolvedValue([]) },
      leaveType: { findMany: jest.fn().mockResolvedValue([]) },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CalendarFiltersService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get(CalendarFiltersService);
  });

  it('returns statuses matching the source system', async () => {
    const result = await service.options();

    expect(result.statuses).toEqual([
      { value: 'PENDING', label: 'Pending' },
      { value: 'APPROVED', label: 'Approved' },
    ]);
  });

  it('carries the department hierarchy', async () => {
    prisma.department.findMany.mockResolvedValue([
      { id: 'd1', name: 'Engineering', parentId: null, sortOrder: 0 },
      { id: 'd2', name: 'Backend', parentId: 'd1', sortOrder: 1 },
    ]);

    const result = await service.options();

    expect(result.departments).toEqual([
      { value: 'd1', label: 'Engineering', parentId: null },
      { value: 'd2', label: 'Backend', parentId: 'd1' },
    ]);
  });

  it('orders org lists by sortOrder then name', async () => {
    prisma.position.findMany.mockResolvedValue([
      { id: 'p1', name: 'Backend Engineer', sortOrder: 0 },
      { id: 'p2', name: 'Project Manager', sortOrder: 1 },
    ]);

    await service.options();

    expect(prisma.position.findMany).toHaveBeenCalledWith({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  });

  it('orders leave types by sortOrder alone', async () => {
    await service.options();

    expect(prisma.leaveType.findMany).toHaveBeenCalledWith({
      orderBy: { sortOrder: 'asc' },
    });
  });

  it('maps people ordered by full name', async () => {
    prisma.employee.findMany.mockResolvedValue([
      { id: 'e1', fullName: 'Daniel Weber' },
      { id: 'e2', fullName: 'Sofia Rossi' },
    ]);

    const result = await service.options();

    expect(prisma.employee.findMany).toHaveBeenCalledWith({
      orderBy: { fullName: 'asc' },
    });
    expect(result.people).toEqual([
      { value: 'e1', label: 'Daniel Weber' },
      { value: 'e2', label: 'Sofia Rossi' },
    ]);
  });

  it('maps divisions, locations and teams to value/label options', async () => {
    prisma.division.findMany.mockResolvedValue([
      { id: 'v1', name: 'Product', sortOrder: 0 },
    ]);
    prisma.location.findMany.mockResolvedValue([
      { id: 'l1', name: 'Kyiv', sortOrder: 0 },
    ]);
    prisma.team.findMany.mockResolvedValue([
      { id: 't1', name: 'Platform', sortOrder: 0 },
    ]);

    const result = await service.options();

    expect(result.divisions).toEqual([{ value: 'v1', label: 'Product' }]);
    expect(result.locations).toEqual([{ value: 'l1', label: 'Kyiv' }]);
    expect(result.teams).toEqual([{ value: 't1', label: 'Platform' }]);
  });
});
