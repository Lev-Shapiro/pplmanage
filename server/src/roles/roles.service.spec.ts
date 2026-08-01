import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../shared/database/prisma.service';
import { RolesService } from './roles.service';

const administratorsRole = {
  id: 'role-administrators',
  name: 'Administrators',
  description:
    'Administrators are superusers, they have access to everything and can manage all data',
  type: 'SYSTEM',
  order: 0,
  _count: { members: 2 },
};

const allPeopleRole = {
  id: 'role-all-people',
  name: 'All people',
  description: 'Access rights to view other people in your company',
  type: 'SYSTEM',
  order: 1,
  _count: { members: 94 },
};

const accountantRole = {
  id: 'role-accountant',
  name: 'Accountant',
  description: null,
  type: 'CUSTOM',
  order: 0,
  _count: { members: 2 },
};

describe('RolesService', () => {
  let service: RolesService;
  let prisma: {
    role: Record<string, jest.Mock>;
    employeeRole: Record<string, jest.Mock>;
    rolePermission: Record<string, jest.Mock>;
    roleFieldPermission: Record<string, jest.Mock>;
    $transaction: jest.Mock<Promise<unknown[]>, [unknown[]]>;
  };
  let createManyMock: jest.Mock<
    { operation: string },
    [
      {
        data: {
          key: string;
          enabled: boolean;
          access: string | null;
          values: string[];
        }[];
      },
    ]
  >;

  beforeEach(async () => {
    prisma = {
      role: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            administratorsRole,
            allPeopleRole,
            accountantRole,
          ]),
        findUnique: jest.fn().mockResolvedValue(accountantRole),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      employeeRole: {
        count: jest.fn().mockResolvedValue(0),
      },
      rolePermission: {
        findMany: jest.fn().mockResolvedValue([]),
        deleteMany: jest
          .fn()
          .mockReturnValue({ operation: 'rolePermission.deleteMany' }),
        createMany: jest
          .fn()
          .mockReturnValue({ operation: 'rolePermission.createMany' }),
      },
      roleFieldPermission: {
        findMany: jest.fn().mockResolvedValue([]),
        deleteMany: jest
          .fn()
          .mockReturnValue({ operation: 'roleFieldPermission.deleteMany' }),
        createMany: jest
          .fn()
          .mockReturnValue({ operation: 'roleFieldPermission.createMany' }),
      },
      $transaction: jest.fn().mockResolvedValue([]) as jest.Mock<
        Promise<unknown[]>,
        [unknown[]]
      >,
    };
    createManyMock = prisma.rolePermission.createMany as jest.Mock<
      { operation: string },
      [
        {
          data: {
            key: string;
            enabled: boolean;
            access: string | null;
            values: string[];
          }[];
        },
      ]
    >;

    const module: TestingModule = await Test.createTestingModule({
      providers: [RolesService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(RolesService);
  });

  describe('findAll', () => {
    it('lists system roles before custom roles, each ordered by order', async () => {
      const result = await service.findAll();

      expect(prisma.role.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ type: 'asc' }, { order: 'asc' }],
        }),
      );
      expect(result.map((role) => role.name)).toEqual([
        'Administrators',
        'All people',
        'Accountant',
      ]);
      expect(result.map((role) => role.type)).toEqual([
        'SYSTEM',
        'SYSTEM',
        'CUSTOM',
      ]);
    });

    it('derives memberCount from the EmployeeRole count', async () => {
      const result = await service.findAll();

      expect(prisma.role.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: { _count: { select: { members: true } } },
        }),
      );
      expect(result.map((role) => role.memberCount)).toEqual([2, 94, 2]);
      expect(prisma.employeeRole.count).not.toHaveBeenCalled();
    });
  });

  describe('savePermissions', () => {
    it('rejects unknown permission keys with BadRequestException', async () => {
      await expect(
        service.savePermissions(accountantRole.id, {
          permissions: [
            {
              key: 'calendar.notARealPermission',
              enabled: true,
              access: null,
              values: [],
            },
          ],
          fieldPermissions: [],
        }),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('clears descendant permissions when a parent toggle is saved as false', async () => {
      await service.savePermissions('role-1', {
        permissions: [
          { key: 'calendar.access', enabled: false, access: null, values: [] },
          {
            key: 'calendar.viewBirthdays',
            enabled: true,
            access: null,
            values: [],
          },
        ],
        fieldPermissions: [],
      });

      const written = createManyMock.mock.calls[0][0].data;
      expect(written).toContainEqual(
        expect.objectContaining({
          key: 'calendar.viewBirthdays',
          enabled: false,
        }),
      );
    });

    it('saves permissions and field permissions in a single transaction', async () => {
      await service.savePermissions(accountantRole.id, {
        permissions: [
          {
            key: 'home.publishAnnouncements',
            enabled: true,
            access: null,
            values: [],
          },
        ],
        fieldPermissions: [{ fieldId: 'field-name', access: 'VIEW' }],
      });

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);

      const operations = prisma.$transaction.mock.calls[0][0];
      expect(operations).toEqual([
        { operation: 'rolePermission.deleteMany' },
        { operation: 'rolePermission.createMany' },
        { operation: 'roleFieldPermission.deleteMany' },
        { operation: 'roleFieldPermission.createMany' },
      ]);
    });

    it('allows saving permissions on a system role', async () => {
      prisma.role.findUnique.mockResolvedValue(allPeopleRole);

      await service.savePermissions(allPeopleRole.id, {
        permissions: [
          {
            key: 'home.publishAnnouncements',
            enabled: true,
            access: null,
            values: [],
          },
        ],
        fieldPermissions: [],
      });

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    });
  });

  describe('create', () => {
    it('translates a slug unique-constraint violation into ConflictException', async () => {
      prisma.role.aggregate = jest
        .fn()
        .mockResolvedValue({ _max: { order: 0 } });
      prisma.role.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: '6.0.0',
          meta: { target: ['slug'] },
        }),
      );

      await expect(service.create({ name: 'sales!' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('system role guards', () => {
    it('rejects deleting a system role with ForbiddenException', async () => {
      prisma.role.findUnique.mockResolvedValue(allPeopleRole);

      await expect(service.remove(allPeopleRole.id)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.role.delete).not.toHaveBeenCalled();
    });

    it('rejects renaming a system role with ForbiddenException', async () => {
      prisma.role.findUnique.mockResolvedValue(allPeopleRole);

      await expect(
        service.update(allPeopleRole.id, { name: 'Everyone' }),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.role.update).not.toHaveBeenCalled();
    });
  });
});
