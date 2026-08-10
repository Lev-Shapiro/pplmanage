import { Injectable, NotFoundException } from '@nestjs/common';
import {
  EmployeeStatus,
  JobLevel,
  Prisma,
  WorkType,
} from '../generated/prisma/client';
import { PrismaService } from '../shared/database/prisma.service';
import {
  DirectoryQueryDto,
  SortDirection,
  SortField,
} from './dto/directory-query.dto';
import { DepartmentNodeDto } from './dto/department-node.dto';
import { DirectoryResultDto } from './dto/directory-result.dto';
import { FilterOptionsDto } from './dto/filter-options.dto';
import { OrgChartNodeDto } from './dto/org-chart-node.dto';
import { PersonProfileDto } from './dto/person-profile.dto';
import { TeamCardDto } from './dto/team-card.dto';
import { TeamsQueryDto } from './dto/teams-query.dto';
import {
  EMPLOYEE_STATUS_BY_LABEL,
  EMPLOYEE_STATUS_LABELS,
  JOB_LEVEL_BY_LABEL,
  JOB_LEVEL_LABELS,
  WORK_TYPE_BY_LABEL,
  WORK_TYPE_LABELS,
} from './people-enum-labels';
import {
  toDepartmentNodeDto,
  toDirectoryItemDto,
  toOrgChartNodeDto,
  toPersonProfileDto,
  toTeamCardDto,
} from './people.mapper';

const PER_PAGE = 24;
const EMPTY_VALUE = 'empty';
const NOT_EMPTY_VALUE = 'not empty';
const MATCHES_NO_EMPLOYEE: Prisma.EmployeeWhereInput = { id: { in: [] } };
const MATCHES_EVERY_EMPLOYEE: Prisma.EmployeeWhereInput = {};

function buildFilterCondition(
  values: string[] | undefined,
  toRealCondition: (real: string[]) => Prisma.EmployeeWhereInput | undefined,
  emptyCondition: Prisma.EmployeeWhereInput,
  notEmptyCondition: Prisma.EmployeeWhereInput,
): Prisma.EmployeeWhereInput | undefined {
  const list = values ?? [];
  const real = list.filter(
    (value) => value !== EMPTY_VALUE && value !== NOT_EMPTY_VALUE,
  );

  const conditions: Prisma.EmployeeWhereInput[] = [];
  const realCondition = real.length > 0 ? toRealCondition(real) : undefined;
  if (realCondition) conditions.push(realCondition);
  if (list.includes(EMPTY_VALUE)) conditions.push(emptyCondition);
  if (list.includes(NOT_EMPTY_VALUE)) conditions.push(notEmptyCondition);

  if (conditions.length === 0) return undefined;
  return conditions.length === 1 ? conditions[0] : { OR: conditions };
}

function workTypeCondition(
  labels: string[],
): Prisma.EmployeeWhereInput | undefined {
  const values = labels
    .map((label) => WORK_TYPE_BY_LABEL[label])
    .filter((value): value is WorkType => value !== undefined);
  return values.length > 0 ? { workType: { in: values } } : undefined;
}

function jobLevelCondition(
  labels: string[],
): Prisma.EmployeeWhereInput | undefined {
  const values = labels
    .map((label) => JOB_LEVEL_BY_LABEL[label])
    .filter((value): value is JobLevel => value !== undefined);
  return values.length > 0 ? { jobLevel: { in: values } } : undefined;
}

function statusCondition(
  labels: string[],
): Prisma.EmployeeWhereInput | undefined {
  const values = labels
    .map((label) => EMPLOYEE_STATUS_BY_LABEL[label])
    .filter((value): value is EmployeeStatus => value !== undefined);
  return values.length > 0 ? { status: { in: values } } : undefined;
}

function buildWhere(query: DirectoryQueryDto): Prisma.EmployeeWhereInput {
  const where: Prisma.EmployeeWhereInput = {};
  if (query.search) {
    where.fullName = { contains: query.search, mode: 'insensitive' };
  }

  const conditions = [
    buildFilterCondition(
      query.position,
      (names) => ({ position: { name: { in: names } } }),
      { positionId: null },
      { positionId: { not: null } },
    ),
    buildFilterCondition(
      query.department,
      (names) => ({ department: { name: { in: names } } }),
      { departmentId: null },
      { departmentId: { not: null } },
    ),
    buildFilterCondition(
      query.division,
      (names) => ({ division: { name: { in: names } } }),
      { divisionId: null },
      { divisionId: { not: null } },
    ),
    buildFilterCondition(
      query.location,
      (names) => ({ location: { name: { in: names } } }),
      { locationId: null },
      { locationId: { not: null } },
    ),
    buildFilterCondition(
      query.workType,
      workTypeCondition,
      { workType: null },
      { workType: { not: null } },
    ),
    buildFilterCondition(
      query.jobLevel,
      jobLevelCondition,
      { jobLevel: null },
      { jobLevel: { not: null } },
    ),
    buildFilterCondition(
      query.status,
      statusCondition,
      MATCHES_NO_EMPLOYEE,
      MATCHES_EVERY_EMPLOYEE,
    ),
    buildFilterCondition(
      query.manager,
      (names) => ({ manager: { fullName: { in: names } } }),
      { managerId: null },
      { managerId: { not: null } },
    ),
    buildFilterCondition(
      query.team,
      (names) => ({
        teamMemberships: { some: { team: { name: { in: names } } } },
      }),
      { teamMemberships: { none: {} } },
      { teamMemberships: { some: {} } },
    ),
  ].filter(
    (condition): condition is Prisma.EmployeeWhereInput =>
      condition !== undefined,
  );

  if (conditions.length > 0) {
    where.AND = conditions;
  }

  return where;
}

function compareTeamNameAscending(a: { name: string }, b: { name: string }) {
  return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
}

interface DepartmentHeadcountRow {
  id: string;
  parentId: string | null;
  directHeadcount: number;
}

function computeDescendantHeadcountById(
  departments: DepartmentHeadcountRow[],
): Map<string, number> {
  const childrenByParentId = new Map<string, DepartmentHeadcountRow[]>();
  for (const department of departments) {
    if (department.parentId === null) continue;
    const siblings = childrenByParentId.get(department.parentId) ?? [];
    siblings.push(department);
    childrenByParentId.set(department.parentId, siblings);
  }

  const subtreeHeadcountById = new Map<string, number>();
  function subtreeHeadcount(department: DepartmentHeadcountRow): number {
    const cached = subtreeHeadcountById.get(department.id);
    if (cached !== undefined) return cached;

    const children = childrenByParentId.get(department.id) ?? [];
    const total =
      department.directHeadcount +
      children.reduce((sum, child) => sum + subtreeHeadcount(child), 0);

    subtreeHeadcountById.set(department.id, total);
    return total;
  }

  return new Map(
    departments.map((department) => [
      department.id,
      subtreeHeadcount(department) - department.directHeadcount,
    ]),
  );
}

function buildOrderBy(
  sort: SortField,
  direction: SortDirection,
): Prisma.EmployeeOrderByWithRelationInput {
  switch (sort) {
    case 'position':
      return { position: { name: direction } };
    case 'department':
      return { department: { name: direction } };
    case 'division':
      return { division: { name: direction } };
    case 'location':
      return { location: { name: direction } };
    case 'startsOn':
      return { hireDate: direction };
    case 'manager':
      return { manager: { fullName: direction } };
    case 'fullName':
    default:
      return { fullName: direction };
  }
}

@Injectable()
export class PeopleService {
  constructor(private readonly prisma: PrismaService) {}

  async directory(query: DirectoryQueryDto): Promise<DirectoryResultDto> {
    const page = query.page && query.page > 0 ? query.page : 1;
    const direction = query.direction ?? 'asc';
    const where = buildWhere(query);
    const orderBy = buildOrderBy(query.sort ?? 'fullName', direction);

    const [rows, total] = await Promise.all([
      this.prisma.employee.findMany({
        where,
        orderBy,
        skip: (page - 1) * PER_PAGE,
        take: PER_PAGE,
        include: {
          position: { select: { name: true } },
          department: { select: { name: true } },
          location: { select: { name: true } },
          manager: { select: { id: true, fullName: true } },
        },
      }),
      this.prisma.employee.count({ where }),
    ]);

    return {
      items: rows.map(toDirectoryItemDto),
      total,
      page,
      perPage: PER_PAGE,
    };
  }

  async profile(id: string): Promise<PersonProfileDto> {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      include: {
        position: { select: { name: true } },
        department: { select: { name: true } },
        division: { select: { name: true } },
        location: { select: { name: true } },
        team: { select: { name: true } },
        manager: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            position: { select: { name: true } },
          },
        },
        reports: {
          orderBy: { fullName: 'asc' },
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            position: { select: { name: true } },
          },
        },
      },
    });

    if (!employee) {
      throw new NotFoundException(`Employee ${id} not found`);
    }

    return toPersonProfileDto({
      ...employee,
      statusLabel: EMPLOYEE_STATUS_LABELS[employee.status],
      workTypeLabel: employee.workType
        ? WORK_TYPE_LABELS[employee.workType]
        : null,
      jobLevelLabel: employee.jobLevel
        ? JOB_LEVEL_LABELS[employee.jobLevel]
        : null,
    });
  }

  async filterOptions(): Promise<FilterOptionsDto> {
    const [positions, departments, divisions, locations, managers, teams] =
      await Promise.all([
        this.prisma.position.findMany({
          orderBy: { sortOrder: 'asc' },
          select: { name: true },
        }),
        this.prisma.department.findMany({
          orderBy: { sortOrder: 'asc' },
          select: { id: true, name: true, parentId: true, sortOrder: true },
        }),
        this.prisma.division.findMany({
          orderBy: { sortOrder: 'asc' },
          select: { name: true },
        }),
        this.prisma.location.findMany({
          orderBy: { sortOrder: 'asc' },
          select: { name: true },
        }),
        this.prisma.employee.findMany({
          where: { reports: { some: {} } },
          orderBy: { fullName: 'asc' },
          select: { fullName: true },
        }),
        this.prisma.team.findMany({
          orderBy: { sortOrder: 'asc' },
          select: { name: true },
        }),
      ]);

    return {
      positions: positions.map((position) => position.name),
      departments,
      departmentLevels: [],
      divisions: divisions.map((division) => division.name),
      locations: locations.map((location) => location.name),
      workTypes: Object.values(WORK_TYPE_LABELS),
      jobLevels: Object.values(JOB_LEVEL_LABELS),
      statuses: Object.values(EMPLOYEE_STATUS_LABELS),
      managers: [...new Set(managers.map((manager) => manager.fullName))],
      teams: teams.map((team) => team.name),
    };
  }

  async teams(query: TeamsQueryDto): Promise<TeamCardDto[]> {
    const where: Prisma.TeamWhereInput = query.search
      ? { name: { contains: query.search, mode: 'insensitive' } }
      : {};

    const rows = await this.prisma.team.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        lead: {
          select: {
            id: true,
            fullName: true,
            position: { select: { name: true } },
          },
        },
        members: {
          orderBy: { employee: { fullName: 'asc' } },
          include: {
            employee: {
              select: {
                id: true,
                fullName: true,
                position: { select: { name: true } },
                avatarUrl: true,
              },
            },
          },
        },
      },
    });

    const sorted = [...rows].sort(compareTeamNameAscending);

    return sorted.map(toTeamCardDto);
  }

  async orgChart(): Promise<OrgChartNodeDto[]> {
    const rows = await this.prisma.employee.findMany({
      orderBy: { fullName: 'asc' },
      select: {
        id: true,
        fullName: true,
        avatarUrl: true,
        managerId: true,
        isCurrentUser: true,
        position: { select: { name: true } },
      },
    });

    return rows.map(toOrgChartNodeDto);
  }

  async departmentChart(): Promise<DepartmentNodeDto[]> {
    const rows = await this.prisma.department.findMany({
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        parentId: true,
        name: true,
        headName: true,
        directHeadcount: true,
        head: { select: { fullName: true } },
      },
    });

    const descendantHeadcountById = computeDescendantHeadcountById(rows);

    return rows.map((row) =>
      toDepartmentNodeDto(row, descendantHeadcountById.get(row.id) ?? 0),
    );
  }
}
