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
        findUnique: jest.fn(),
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
    it('resolves the employee by the given id and includes the position relation', async () => {
      prisma.employee.findUnique.mockImplementation(
        (args: {
          where?: { id?: string };
          include?: { position?: boolean };
        }) =>
          args?.where?.id === 'employee-1'
            ? {
                id: 'employee-1',
                fullName: 'Lev Shapiro',
                avatarUrl: null,
                ...(args?.include?.position
                  ? { position: { name: 'Software Engineer' } }
                  : {}),
              }
            : null,
      );

      const employee = await service.findCurrentOrThrow('employee-1');

      expect(toEmployeeDto(employee).jobTitle).toBe('Software Engineer');
      expect(prisma.employee.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'employee-1' } }),
      );
    });

    it('throws NotFoundException when no employee exists for the given id', async () => {
      prisma.employee.findUnique.mockResolvedValue(null);

      await expect(
        service.findCurrentOrThrow('missing-employee-id'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
