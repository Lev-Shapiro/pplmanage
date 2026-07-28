import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../shared/database/prisma.service';
import { toEmployeeDto } from '../employees/employee.mapper';
import { CurrentEmployeeService } from './current-employee.service';

describe('CurrentEmployeeService', () => {
  let service: CurrentEmployeeService;
  let prisma: { employee: Record<string, jest.Mock> };

  beforeEach(async () => {
    prisma = {
      employee: {
        findFirst: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CurrentEmployeeService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get(CurrentEmployeeService);
  });

  describe('findCurrentOrThrow', () => {
    it('includes the position relation so the mapped jobTitle is populated', async () => {
      prisma.employee.findFirst.mockImplementation(
        (args: { include?: { position?: boolean } }) => ({
          id: 'employee-1',
          fullName: 'Lev Shapiro',
          avatarUrl: null,
          ...(args?.include?.position
            ? { position: { name: 'Software Engineer' } }
            : {}),
        }),
      );

      const employee = await service.findCurrentOrThrow();

      expect(toEmployeeDto(employee).jobTitle).toBe('Software Engineer');
    });

    it('throws NotFoundException when no current employee exists', async () => {
      prisma.employee.findFirst.mockResolvedValue(null);

      await expect(service.findCurrentOrThrow()).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
