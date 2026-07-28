import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../shared/database/prisma.service';
import { EmployeesService } from './employees.service';

describe('EmployeesService', () => {
  let service: EmployeesService;
  let prisma: { employee: Record<string, jest.Mock> };

  beforeEach(async () => {
    prisma = {
      employee: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmployeesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get(EmployeesService);
  });

  describe('search', () => {
    it('searches by full name case-insensitively, ordered by name and capped at 20', async () => {
      prisma.employee.findMany.mockResolvedValue([
        {
          id: 'employee-sofia',
          fullName: 'Sofia Rossi',
          jobTitle: 'Project Manager',
          avatarUrl: null,
        },
      ]);

      const result = await service.search('SOF');

      expect(prisma.employee.findMany).toHaveBeenCalledWith({
        where: { fullName: { contains: 'SOF', mode: 'insensitive' } },
        include: { position: true },
        orderBy: { fullName: 'asc' },
        take: 20,
      });
      expect(result).toHaveLength(1);
      expect(result[0].fullName).toBe('Sofia Rossi');
    });
  });

  describe('anniversaries', () => {
    const daniel = {
      id: 'employee-daniel',
      fullName: 'Daniel Weber',
      jobTitle: 'Backend Engineer',
      avatarUrl: null,
      hireDate: new Date('2023-07-14'),
    };
    const sofia = {
      id: 'employee-sofia',
      fullName: 'Sofia Rossi',
      jobTitle: 'Project Manager',
      avatarUrl: null,
      hireDate: new Date('2022-11-02'),
    };
    const newHire = {
      id: 'employee-new',
      fullName: 'New Hire',
      jobTitle: 'Intern',
      avatarUrl: null,
      hireDate: new Date('2026-07-10'),
    };

    beforeEach(() => {
      jest.useFakeTimers().setSystemTime(new Date('2026-07-26T12:00:00.000Z'));
      prisma.employee.findMany.mockResolvedValue([daniel, sofia, newHire]);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('only includes employees hired in the current month before this year, with computed years', async () => {
      const result = await service.anniversaries();

      expect(result).toHaveLength(1);
      expect(result[0].employee.id).toBe(daniel.id);
      expect(result[0].years).toBe(3);
      expect(result[0].date).toBe('2026-07-14');
    });

    it('excludes an employee hired in the same month this year', async () => {
      const result = await service.anniversaries();

      expect(result.some((entry) => entry.employee.id === newHire.id)).toBe(
        false,
      );
    });

    it('excludes an employee hired in a different month', async () => {
      const result = await service.anniversaries();

      expect(result.some((entry) => entry.employee.id === sofia.id)).toBe(
        false,
      );
    });
  });
});
