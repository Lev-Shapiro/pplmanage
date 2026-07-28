import { readFileSync } from 'fs';
import { resolve } from 'path';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../shared/database/prisma.service';
import { OrgChartNodeDto } from './dto/org-chart-node.dto';
import {
  EMPLOYEE_STATUS_LABELS,
  JOB_LEVEL_LABELS,
  WORK_TYPE_LABELS,
} from './people-enum-labels';
import { PeopleService } from './people.service';

interface RawEmployee {
  id: string;
  fullName: string;
  position: string;
  department: string;
  location: string;
  managerId: string;
  startsOn: string;
}

function loadRawEmployees(): RawEmployee[] {
  const filePath = resolve(
    __dirname,
    '../../prisma/seed-data/peopleforce-people.json',
  );
  const source = JSON.parse(readFileSync(filePath, 'utf-8')) as {
    employees: string[][];
  };
  return source.employees.map(
    ([id, fullName, position, department, location, managerId, startsOn]) => ({
      id,
      fullName,
      position,
      department,
      location,
      managerId,
      startsOn,
    }),
  );
}

function toIsoDate(startsOn: string): string {
  const [day, month, year] = startsOn.split('.');
  return `${year}-${month}-${day}`;
}

function toEmail(fullName: string): string {
  const [firstName, lastName] = fullName.toLowerCase().split(' ');
  return `${firstName}.${lastName}@globalcloudteam.example`;
}

function toPrismaRow(employee: RawEmployee, byId: Map<string, RawEmployee>) {
  const manager = byId.get(employee.managerId);
  return {
    id: employee.id,
    fullName: employee.fullName,
    email: toEmail(employee.fullName),
    avatarUrl: null,
    hireDate: new Date(`${toIsoDate(employee.startsOn)}T00:00:00.000Z`),
    position: { name: employee.position },
    department: { name: employee.department },
    location: { name: employee.location },
    manager: manager ? { id: manager.id, fullName: manager.fullName } : null,
  };
}

interface RawTeam {
  id: string;
  name: string;
  leadId: string;
  memberCount: number;
  memberIds: string[];
}

function loadRawTeams(): RawTeam[] {
  const filePath = resolve(
    __dirname,
    '../../prisma/seed-data/peopleforce-people.json',
  );
  const source = JSON.parse(readFileSync(filePath, 'utf-8')) as {
    teams: [string, string, string, number, string[]][];
  };
  return source.teams.map(([id, name, leadId, memberCount, memberIds]) => ({
    id,
    name,
    leadId,
    memberCount,
    memberIds,
  }));
}

function toPrismaTeamRow(team: RawTeam, byId: Map<string, RawEmployee>) {
  const lead = team.leadId ? byId.get(team.leadId) : undefined;
  return {
    id: team.id,
    name: team.name,
    lead: lead
      ? {
          id: lead.id,
          fullName: lead.fullName,
          position: { name: lead.position },
        }
      : null,
    members: team.memberIds.map((memberId) => {
      const employee = byId.get(memberId)!;
      return {
        employee: {
          id: employee.id,
          fullName: employee.fullName,
          position: { name: employee.position },
          avatarUrl: null,
        },
      };
    }),
  };
}

interface RawDepartment {
  id: string;
  parentId: string | null;
  name: string;
  headId: string | null;
  directHeadcount: number;
}

function loadRawDepartments(): {
  departments: RawDepartment[];
  headNamesNotInDirectory: Record<string, string>;
} {
  const filePath = resolve(
    __dirname,
    '../../prisma/seed-data/peopleforce-people.json',
  );
  const source = JSON.parse(readFileSync(filePath, 'utf-8')) as {
    departments: [string, string | null, string, string | null, number][];
    departmentNotes: { headNamesNotInDirectory: Record<string, string> };
  };
  return {
    departments: source.departments.map(
      ([id, parentId, name, headId, directHeadcount]) => ({
        id,
        parentId,
        name,
        headId,
        directHeadcount,
      }),
    ),
    headNamesNotInDirectory: source.departmentNotes.headNamesNotInDirectory,
  };
}

function toPrismaOrgChartEmployeeRow(employee: RawEmployee) {
  return {
    id: employee.id,
    fullName: employee.fullName,
    avatarUrl: null,
    managerId: employee.managerId || null,
    position: employee.position ? { name: employee.position } : null,
  };
}

function toPrismaDepartmentChartRow(
  department: RawDepartment,
  byId: Map<string, RawEmployee>,
  headNamesNotInDirectory: Record<string, string>,
) {
  const headEmployee = department.headId
    ? byId.get(department.headId)
    : undefined;
  return {
    id: department.id,
    parentId: department.parentId,
    name: department.name,
    directHeadcount: department.directHeadcount,
    headName: headNamesNotInDirectory[department.id] ?? null,
    head: headEmployee ? { fullName: headEmployee.fullName } : null,
  };
}

describe('PeopleService', () => {
  let service: PeopleService;
  let prisma: {
    employee: Record<string, jest.Mock>;
    position: Record<string, jest.Mock>;
    department: Record<string, jest.Mock>;
    division: Record<string, jest.Mock>;
    location: Record<string, jest.Mock>;
    team: Record<string, jest.Mock>;
  };
  let rawEmployees: RawEmployee[];
  let byId: Map<string, RawEmployee>;
  let sortedRaw: RawEmployee[];

  beforeEach(async () => {
    prisma = {
      employee: {
        findMany: jest.fn(),
        count: jest.fn(),
      },
      position: {
        findMany: jest.fn(),
      },
      department: {
        findMany: jest.fn(),
      },
      division: {
        findMany: jest.fn(),
      },
      location: {
        findMany: jest.fn(),
      },
      team: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [PeopleService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(PeopleService);

    rawEmployees = loadRawEmployees();
    byId = new Map(rawEmployees.map((employee) => [employee.id, employee]));
    sortedRaw = [...rawEmployees].sort((a, b) =>
      a.fullName.localeCompare(b.fullName),
    );
  });

  describe('directory', () => {
    it('returns page 1 with 24 of a total of 93 employees, matching "Displaying 1 - 24 of 93 in total"', async () => {
      const page1Raw = sortedRaw.slice(0, 24);
      prisma.employee.findMany.mockResolvedValue(
        page1Raw.map((employee) => toPrismaRow(employee, byId)),
      );
      prisma.employee.count.mockResolvedValue(93);

      const result = await service.directory({ page: 1 });

      expect(result.total).toBe(93);
      expect(result.page).toBe(1);
      expect(result.perPage).toBe(24);
      expect(result.items).toHaveLength(24);
    });

    it('defaults to sorting by fullName ascending', async () => {
      const page1Raw = sortedRaw.slice(0, 24);
      prisma.employee.findMany.mockResolvedValue(
        page1Raw.map((employee) => toPrismaRow(employee, byId)),
      );
      prisma.employee.count.mockResolvedValue(93);

      const result = await service.directory({ page: 1 });

      expect(prisma.employee.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { fullName: 'asc' },
          skip: 0,
          take: 24,
        }),
      );
      expect(result.items.map((item) => item.fullName)).toEqual(
        page1Raw.map((employee) => employee.fullName),
      );
    });

    it('sorts by manager producing a manager.fullName orderBy', async () => {
      prisma.employee.findMany.mockResolvedValue([]);
      prisma.employee.count.mockResolvedValue(0);

      await service.directory({ sort: 'manager', direction: 'desc' });

      expect(prisma.employee.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { manager: { fullName: 'desc' } },
        }),
      );
    });

    it('returns the final 21 employees (73 - 93 of 93) on page 4', async () => {
      const page4Raw = sortedRaw.slice(72, 93);
      prisma.employee.findMany.mockResolvedValue(
        page4Raw.map((employee) => toPrismaRow(employee, byId)),
      );
      prisma.employee.count.mockResolvedValue(93);

      const result = await service.directory({ page: 4 });

      expect(prisma.employee.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 72, take: 24 }),
      );
      expect(result.page).toBe(4);
      expect(result.total).toBe(93);
      expect(result.items).toHaveLength(21);
      expect(result.items.map((item) => item.fullName)).toEqual(
        page4Raw.map((employee) => employee.fullName),
      );
    });

    it('exposes id, fullName, position, department, location, manager, startsOn, email and avatarUrl for each item', async () => {
      const first = sortedRaw[0];
      const manager = byId.get(first.managerId)!;
      prisma.employee.findMany.mockResolvedValue([toPrismaRow(first, byId)]);
      prisma.employee.count.mockResolvedValue(93);

      const result = await service.directory({ page: 1 });

      expect(result.items[0]).toEqual({
        id: first.id,
        fullName: first.fullName,
        position: first.position,
        department: first.department,
        location: first.location,
        manager: { id: manager.id, fullName: manager.fullName },
        startsOn: toIsoDate(first.startsOn),
        email: toEmail(first.fullName),
        avatarUrl: null,
      });
    });

    it('filters by manager producing a manager fullName condition', async () => {
      prisma.employee.findMany.mockResolvedValue([]);
      prisma.employee.count.mockResolvedValue(0);

      await service.directory({ manager: ['Alice Smith'] });

      expect(prisma.employee.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { AND: [{ manager: { fullName: { in: ['Alice Smith'] } } }] },
        }),
      );
    });

    it('maps manager "empty" to managerId: null and "not empty" to managerId: { not: null }', async () => {
      prisma.employee.findMany.mockResolvedValue([]);
      prisma.employee.count.mockResolvedValue(0);

      await service.directory({ manager: ['empty'] });
      expect(prisma.employee.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { AND: [{ managerId: null }] } }),
      );

      await service.directory({ manager: ['not empty'] });
      expect(prisma.employee.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { AND: [{ managerId: { not: null } }] },
        }),
      );
    });

    it('filters by team producing a teamMemberships condition', async () => {
      prisma.employee.findMany.mockResolvedValue([]);
      prisma.employee.count.mockResolvedValue(0);

      await service.directory({ team: ['Backend'] });

      expect(prisma.employee.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            AND: [
              {
                teamMemberships: {
                  some: { team: { name: { in: ['Backend'] } } },
                },
              },
            ],
          },
        }),
      );
    });

    it('maps team "empty" to teamMemberships: { none: {} } and "not empty" to teamMemberships: { some: {} }', async () => {
      prisma.employee.findMany.mockResolvedValue([]);
      prisma.employee.count.mockResolvedValue(0);

      await service.directory({ team: ['empty'] });
      expect(prisma.employee.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { AND: [{ teamMemberships: { none: {} } }] },
        }),
      );

      await service.directory({ team: ['not empty'] });
      expect(prisma.employee.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { AND: [{ teamMemberships: { some: {} } }] },
        }),
      );
    });
  });

  describe('filterOptions', () => {
    it('returns labelled enum lists, empty departmentLevels, and the flat department list with parentId preserved', async () => {
      prisma.position.findMany.mockResolvedValue([
        { name: 'Engineer' },
        { name: 'Designer' },
      ]);
      prisma.department.findMany.mockResolvedValue([
        { id: '0', name: 'WizardsDev', parentId: null, sortOrder: 0 },
        { id: '31928', name: 'Y TREE', parentId: '0', sortOrder: 1 },
      ]);
      prisma.division.findMany.mockResolvedValue([{ name: 'RnD' }]);
      prisma.location.findMany.mockResolvedValue([{ name: 'Kyiv' }]);
      prisma.employee.findMany.mockResolvedValue([
        { fullName: 'Alice Smith' },
        { fullName: 'Bob Jones' },
      ]);
      prisma.team.findMany.mockResolvedValue([{ name: 'Backend' }]);

      const result = await service.filterOptions();

      expect(result.positions).toEqual(['Engineer', 'Designer']);
      expect(result.departments).toEqual([
        { id: '0', name: 'WizardsDev', parentId: null, sortOrder: 0 },
        { id: '31928', name: 'Y TREE', parentId: '0', sortOrder: 1 },
      ]);
      expect(result.departmentLevels).toEqual([]);
      expect(result.divisions).toEqual(['RnD']);
      expect(result.locations).toEqual(['Kyiv']);
      expect(result.workTypes).toEqual(Object.values(WORK_TYPE_LABELS));
      expect(result.jobLevels).toEqual(Object.values(JOB_LEVEL_LABELS));
      expect(result.statuses).toEqual(Object.values(EMPLOYEE_STATUS_LABELS));
      expect(result.managers).toEqual(['Alice Smith', 'Bob Jones']);
      expect(result.teams).toEqual(['Backend']);

      expect(prisma.employee.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { reports: { some: {} } },
          orderBy: { fullName: 'asc' },
        }),
      );
    });
  });

  describe('teams', () => {
    let rawTeams: RawTeam[];
    let sortedTeams: RawTeam[];

    beforeEach(() => {
      rawTeams = loadRawTeams();
      sortedTeams = [...rawTeams].sort((a, b) => a.name.localeCompare(b.name));
    });

    it('returns all 33 teams ordered by name ascending, "[Ext] Biobanking" first and "[Int] XCritical CRM" last', async () => {
      prisma.team.findMany.mockResolvedValue(
        sortedTeams.map((team) => toPrismaTeamRow(team, byId)),
      );

      const result = await service.teams({});

      expect(prisma.team.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { name: 'asc' } }),
      );
      expect(result).toHaveLength(33);
      expect(result[0].name).toBe('[Ext] Biobanking');
      expect(result[32].name).toBe('[Int] XCritical CRM');
    });

    it('exposes id, name, lead (id, fullName, position), memberCount and members (id, fullName, position, avatarUrl) for "[Ext] Biobanking"', async () => {
      const biobanking = rawTeams.find(
        (team) => team.name === '[Ext] Biobanking',
      )!;
      const lead = byId.get(biobanking.leadId)!;
      const members = biobanking.memberIds.map((id) => byId.get(id)!);
      prisma.team.findMany.mockResolvedValue([
        toPrismaTeamRow(biobanking, byId),
      ]);

      const result = await service.teams({});

      expect(result[0]).toEqual({
        id: biobanking.id,
        name: biobanking.name,
        lead: { id: lead.id, fullName: lead.fullName, position: lead.position },
        memberCount: 2,
        members: members.map((member) => ({
          id: member.id,
          fullName: member.fullName,
          position: member.position,
          avatarUrl: null,
        })),
      });
    });

    it('returns lead: null, not a throw, for teams with no lead in the source data', async () => {
      const leadlessNames = [
        '[Ext] [INFUSE] Websites',
        '[Int] FX Landings',
        '[Int] MetaDialog',
      ];
      const leadlessTeams = rawTeams.filter((team) =>
        leadlessNames.includes(team.name),
      );
      expect(leadlessTeams).toHaveLength(3);
      prisma.team.findMany.mockResolvedValue(
        leadlessTeams.map((team) => toPrismaTeamRow(team, byId)),
      );

      const result = await service.teams({});

      expect(result).toHaveLength(3);
      for (const team of result) {
        expect(team.lead).toBeNull();
      }
    });

    it('returns memberCount 0 and an empty members array for "[Ext] [CRYSTALISED] - Domenech AI"', async () => {
      const domenech = rawTeams.find(
        (team) => team.name === '[Ext] [CRYSTALISED] - Domenech AI',
      )!;
      prisma.team.findMany.mockResolvedValue([toPrismaTeamRow(domenech, byId)]);

      const result = await service.teams({});

      expect(result[0].memberCount).toBe(0);
      expect(result[0].members).toEqual([]);
    });

    it('returns all 22 members for "[Ext] Y TREE", not a truncated 6', async () => {
      const yTree = rawTeams.find((team) => team.name === '[Ext] Y TREE')!;
      expect(yTree.memberIds).toHaveLength(22);
      prisma.team.findMany.mockResolvedValue([toPrismaTeamRow(yTree, byId)]);

      const result = await service.teams({});

      expect(result[0].memberCount).toBe(22);
      expect(result[0].members).toHaveLength(22);
      expect(result[0].members.map((member) => member.id)).toEqual(
        yTree.memberIds,
      );
    });
  });

  describe('orgChart', () => {
    it('returns all 93 employees as flat nodes exposing id, pid, name, position and avatarUrl', async () => {
      prisma.employee.findMany.mockResolvedValue(
        rawEmployees.map(toPrismaOrgChartEmployeeRow),
      );

      const result = await service.orgChart();

      expect(result).toHaveLength(93);
      expect(result).toEqual(
        expect.arrayContaining(
          rawEmployees.map(
            (employee) =>
              expect.objectContaining({
                id: employee.id,
                pid: employee.managerId || null,
                name: employee.fullName,
                position: employee.position || null,
                avatarUrl: null,
              }) as Partial<OrgChartNodeDto>,
          ),
        ),
      );
    });

    it('gives the employees with no manager in the source data (Kostiantyn Abramenkov, Lev Shapiro, Maksym Oancha, Nikita Kolesnik, Timofey Tsushko, Vera Semenova) pid null without throwing', async () => {
      const managerless = rawEmployees.filter(
        (employee) => employee.managerId === '',
      );
      expect(managerless.map((employee) => employee.fullName).sort()).toEqual([
        'Kostiantyn Abramenkov',
        'Lev Shapiro',
        'Maksym Oancha',
        'Nikita Kolesnik',
        'Timofey Tsushko',
        'Vera Semenova',
      ]);

      prisma.employee.findMany.mockResolvedValue(
        rawEmployees.map(toPrismaOrgChartEmployeeRow),
      );

      const result = await service.orgChart();

      for (const employee of managerless) {
        const node = result.find((item) => item.id === employee.id);
        expect(node?.pid).toBeNull();
      }
    });
  });

  describe('departmentChart', () => {
    let rawDepartments: RawDepartment[];
    let headNamesNotInDirectory: Record<string, string>;

    beforeEach(() => {
      const loaded = loadRawDepartments();
      rawDepartments = loaded.departments;
      headNamesNotInDirectory = loaded.headNamesNotInDirectory;
    });

    it('returns the 14 department nodes with id, parentId, name, headName, directHeadcount and a derived descendantHeadcount, pinning WizardsDev at 89 and RnD at 58', async () => {
      prisma.department.findMany.mockResolvedValue(
        rawDepartments.map((department) =>
          toPrismaDepartmentChartRow(department, byId, headNamesNotInDirectory),
        ),
      );

      const result = await service.departmentChart();

      expect(result).toHaveLength(14);

      const root = result.find((node) => node.id === '0');
      expect(root).toEqual(
        expect.objectContaining({
          id: '0',
          parentId: null,
          name: 'WizardsDev',
          directHeadcount: 93,
          descendantHeadcount: 89,
        }),
      );

      const rnd = result.find((node) => node.id === '67424');
      expect(rnd).toEqual(
        expect.objectContaining({
          id: '67424',
          parentId: '0',
          name: 'RnD',
          directHeadcount: 0,
          descendantHeadcount: 58,
        }),
      );
    });

    it('falls back to the stored free-text headName for department heads who are not directory employees', async () => {
      prisma.department.findMany.mockResolvedValue(
        rawDepartments.map((department) =>
          toPrismaDepartmentChartRow(department, byId, headNamesNotInDirectory),
        ),
      );

      const result = await service.departmentChart();

      const metaMinder = result.find((node) => node.name === 'MetaMinder');
      expect(metaMinder?.headName).toBe('Michael Barbarich');

      const webApp = result.find((node) => node.name === 'WebApp');
      expect(webApp?.headName).toBe('Alina Vlasova');
    });
  });
});
