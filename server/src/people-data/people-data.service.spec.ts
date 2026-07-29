import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../shared/database/prisma.service';
import { PeopleDataService } from './people-data.service';

const employeeIdField = {
  id: 'field-employee-id',
  groupId: 'group-personal',
  name: 'Employee ID',
  type: 'SYSTEM',
  description: null,
  options: [],
  isSystem: true,
  isRequired: false,
  isEnabled: true,
  order: 0,
};

const nameField = {
  id: 'field-name',
  groupId: 'group-personal',
  name: 'Name',
  type: 'SYSTEM',
  description: null,
  options: [],
  isSystem: true,
  isRequired: true,
  isEnabled: true,
  order: 1,
};

const cityOfResidenceField = {
  id: 'field-city-of-residence',
  groupId: 'group-personal',
  name: 'City of residence',
  type: 'SINGLE_LINE_TEXT',
  description: 'The city the employee currently lives in',
  options: [],
  isSystem: false,
  isRequired: false,
  isEnabled: true,
  order: 2,
};

const workPhoneField = {
  id: 'field-work-phone',
  groupId: 'group-contact',
  name: 'Work phone',
  type: 'SYSTEM',
  description: null,
  options: [],
  isSystem: true,
  isRequired: false,
  isEnabled: true,
  order: 0,
};

const personalGroup = {
  id: 'group-personal',
  tab: 'PERSONAL',
  slug: 'personal',
  name: 'Personal',
  order: 0,
  isSystem: true,
  supportsHistory: false,
  fields: [employeeIdField, nameField, cityOfResidenceField],
};

const contactGroup = {
  id: 'group-contact',
  tab: 'PERSONAL',
  slug: 'contact',
  name: 'Contact',
  order: 1,
  isSystem: true,
  supportsHistory: false,
  fields: [workPhoneField],
};

describe('PeopleDataService', () => {
  let service: PeopleDataService;
  let prisma: {
    peopleFieldGroup: Record<string, jest.Mock>;
    peopleField: Record<string, jest.Mock>;
    profileSummaryField: Record<string, jest.Mock>;
    $transaction: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      peopleFieldGroup: {
        findMany: jest.fn().mockResolvedValue([personalGroup, contactGroup]),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      peopleField: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
        aggregate: jest.fn().mockResolvedValue({ _max: { order: 2 } }),
        count: jest.fn().mockResolvedValue(39),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      profileSummaryField: {
        findMany: jest.fn().mockResolvedValue([
          {
            fieldId: employeeIdField.id,
            order: 0,
            field: { id: employeeIdField.id, name: employeeIdField.name },
          },
        ]),
        deleteMany: jest.fn().mockReturnValue({ operation: 'deleteMany' }),
        createMany: jest.fn().mockReturnValue({ operation: 'createMany' }),
      },
      $transaction: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PeopleDataService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get(PeopleDataService);
  });

  describe('findTab', () => {
    it('returns groups ordered by order with their fields ordered by order', async () => {
      const result = await service.findTab('PERSONAL');

      expect(prisma.peopleFieldGroup.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tab: 'PERSONAL' },
          orderBy: { order: 'asc' },
          include: { fields: { orderBy: { order: 'asc' } } },
        }),
      );
      expect(result.groups.map((group) => group.name)).toEqual([
        'Personal',
        'Contact',
      ]);
      expect(result.groups[0].fields.map((field) => field.name)).toEqual([
        'Employee ID',
        'Name',
        'City of residence',
      ]);
    });

    it('counts fields across every tab, not just the requested one', async () => {
      const result = await service.findTab('PERSONAL');

      const countMock = prisma.peopleField.count as jest.Mock<
        Promise<number>,
        [{ where?: unknown }?]
      >;
      const countArgs = countMock.mock.calls[0]?.[0];
      expect(countArgs?.where).toBeUndefined();
      expect(result.totalFields).toBe(39);
      expect(result.totalTables).toBe(0);
    });
  });

  describe('system row guards', () => {
    it('rejects deleting a system field with ForbiddenException', async () => {
      prisma.peopleField.findUnique.mockResolvedValue(nameField);

      await expect(service.deleteField(nameField.id)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.peopleField.delete).not.toHaveBeenCalled();
    });

    it('rejects deleting a system group with ForbiddenException', async () => {
      prisma.peopleFieldGroup.findUnique.mockResolvedValue(personalGroup);

      await expect(service.deleteGroup(personalGroup.id)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.peopleFieldGroup.delete).not.toHaveBeenCalled();
    });

    it('rejects renaming a system field with ForbiddenException', async () => {
      prisma.peopleField.findUnique.mockResolvedValue(nameField);

      await expect(
        service.updateField(nameField.id, { name: 'Full name' }),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.peopleField.update).not.toHaveBeenCalled();
    });

    it('rejects renaming a system group with ForbiddenException', async () => {
      prisma.peopleFieldGroup.findUnique.mockResolvedValue(personalGroup);

      await expect(
        service.updateGroup(personalGroup.id, { name: 'Personal details' }),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.peopleFieldGroup.update).not.toHaveBeenCalled();
    });

    it('allows toggling isEnabled on a system field', async () => {
      prisma.peopleField.findUnique.mockResolvedValue(nameField);
      prisma.peopleField.update.mockResolvedValue({
        ...nameField,
        isEnabled: false,
      });

      await service.updateField(nameField.id, { isEnabled: false });

      const updateData: unknown = expect.objectContaining({
        isEnabled: false,
      });
      expect(prisma.peopleField.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: nameField.id },
          data: updateData,
        }),
      );
    });
  });

  describe('updateSummary', () => {
    it('replaces the whole summary set in one transaction', async () => {
      await service.updateSummary([workPhoneField.id, nameField.id]);

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);

      const transactionMock = prisma.$transaction as jest.Mock<
        Promise<unknown[]>,
        [unknown[]]
      >;
      const operations = transactionMock.mock.calls[0][0];
      expect(operations).toEqual([
        { operation: 'deleteMany' },
        { operation: 'createMany' },
      ]);

      const createManyMock = prisma.profileSummaryField.createMany as jest.Mock<
        { operation: string },
        [{ data: { fieldId: string; order: number }[] }]
      >;
      const createdRows = createManyMock.mock.calls[0][0];
      expect(createdRows.data.map((row) => row.fieldId)).toEqual([
        workPhoneField.id,
        nameField.id,
      ]);
      expect(createdRows.data.map((row) => row.order)).toEqual(
        [...createdRows.data.map((row) => row.order)].sort((a, b) => a - b),
      );
    });
  });
});
