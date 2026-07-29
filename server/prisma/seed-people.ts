import { readFileSync } from 'fs';
import { resolve } from 'path';
import { PrismaClient } from '../src/generated/prisma/client';
import { EmployeeStatus, JobLevel, WorkType } from '../src/generated/prisma/enums';

type RawDepartment = [
  id: string,
  parentId: string | null,
  name: string,
  headId: string | null,
  directHeadcount: number,
];

type RawEmployee = [
  id: string,
  fullName: string,
  position: string,
  department: string,
  location: string,
  managerId: string,
  startsOn: string,
];

type RawProfile = [
  id: string,
  email: string,
  workType: string,
  division: string,
  jobLevel: string,
];

type RawTeam = [
  id: string,
  name: string,
  leadId: string,
  memberCount: number,
  memberIds: string[],
];

type PeopleForceData = {
  catalogues: {
    divisions: string[];
    locations: string[];
    positions: string[];
  };
  departments: RawDepartment[];
  departmentNotes: { headNamesNotInDirectory: Record<string, string> };
  employees: RawEmployee[];
  profiles: RawProfile[];
  teams: RawTeam[];
};

const CURRENT_USER_EMPLOYEE_ID = '770057';

const workTypeByLabel: Record<string, WorkType> = {
  Bench: WorkType.BENCH,
  'Career Break': WorkType.CAREER_BREAK,
  Freelance: WorkType.FREELANCE,
  'Full-time': WorkType.FULL_TIME,
  'Part-time': WorkType.PART_TIME,
};

const jobLevelByLabel: Record<string, JobLevel> = {
  Senior: JobLevel.SENIOR,
  Middle: JobLevel.MIDDLE,
  Junior: JobLevel.JUNIOR,
  Lead: JobLevel.LEAD,
  Entry: JobLevel.ENTRY,
  Executive: JobLevel.EXECUTIVE,
  'Team Lead': JobLevel.TEAM_LEAD,
};

function loadPeopleForceData(): PeopleForceData {
  const filePath = resolve(__dirname, 'seed-data/peopleforce-people.json');
  return JSON.parse(readFileSync(filePath, 'utf-8')) as PeopleForceData;
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function hireDateFromStartsOn(startsOn: string): Date {
  const [day, month, year] = startsOn.split('.');
  return new Date(`${year}-${month}-${day}T00:00:00.000Z`);
}

async function seedPositions(
  prisma: PrismaClient,
  names: string[],
): Promise<Map<string, string>> {
  const idByName = new Map<string, string>();

  for (const [index, name] of names.entries()) {
    const record = await prisma.position.upsert({
      where: { name },
      update: { sortOrder: index },
      create: { name, sortOrder: index },
    });
    idByName.set(name, record.id);
  }

  return idByName;
}

async function seedLocations(
  prisma: PrismaClient,
  names: string[],
): Promise<Map<string, string>> {
  const idByName = new Map<string, string>();

  for (const [index, name] of names.entries()) {
    const record = await prisma.location.upsert({
      where: { name },
      update: { sortOrder: index },
      create: { name, sortOrder: index },
    });
    idByName.set(name, record.id);
  }

  return idByName;
}

async function seedDivisions(
  prisma: PrismaClient,
  names: string[],
): Promise<Map<string, string>> {
  const idByName = new Map<string, string>();

  for (const [index, name] of names.entries()) {
    const record = await prisma.division.upsert({
      where: { name },
      update: { sortOrder: index },
      create: { name, sortOrder: index },
    });
    idByName.set(name, record.id);
  }

  return idByName;
}

function collectImplicitDepartmentHeadcounts(
  employees: RawEmployee[],
  chartDepartmentNames: Set<string>,
): Map<string, number> {
  const directHeadcountByName = new Map<string, number>();

  for (const [, , , department] of employees) {
    if (!department || chartDepartmentNames.has(department)) continue;
    directHeadcountByName.set(department, (directHeadcountByName.get(department) ?? 0) + 1);
  }

  return directHeadcountByName;
}

async function reconcileLegacyRows(
  prisma: PrismaClient,
  data: PeopleForceData,
  implicitDepartmentHeadcounts: Map<string, number>,
): Promise<void> {
  const teamExternalIds = data.teams.map(([externalId]) => externalId);
  const departmentExternalIds = [
    ...data.departments.map(([externalId]) => externalId),
    ...[...implicitDepartmentHeadcounts.keys()].map(slugify),
  ];
  const employeeExternalIds = data.employees.map(([externalId]) => externalId);

  await prisma.team.deleteMany({
    where: { OR: [{ externalId: null }, { externalId: { notIn: teamExternalIds } }] },
  });
  await prisma.department.deleteMany({
    where: { OR: [{ externalId: null }, { externalId: { notIn: departmentExternalIds } }] },
  });
  await prisma.employee.deleteMany({
    where: { OR: [{ externalId: null }, { externalId: { notIn: employeeExternalIds } }] },
  });
}

async function seedChartDepartments(
  prisma: PrismaClient,
  departments: RawDepartment[],
  headNamesNotInDirectory: Record<string, string>,
): Promise<Map<string, string>> {
  const departmentIdByExternalId = new Map<string, string>();

  for (const [index, [externalId, , name, , directHeadcount]] of departments.entries()) {
    const headName = headNamesNotInDirectory[externalId] ?? null;

    const record = await prisma.department.upsert({
      where: { externalId },
      update: { name, headName, directHeadcount, sortOrder: index },
      create: { externalId, name, headName, directHeadcount, sortOrder: index },
    });
    departmentIdByExternalId.set(externalId, record.id);
  }

  return departmentIdByExternalId;
}

async function seedDepartmentParents(
  prisma: PrismaClient,
  departments: RawDepartment[],
  departmentIdByExternalId: Map<string, string>,
): Promise<void> {
  for (const [externalId, parentExternalId] of departments) {
    if (!parentExternalId) continue;
    const id = departmentIdByExternalId.get(externalId);
    const parentId = departmentIdByExternalId.get(parentExternalId);
    if (!id || !parentId) continue;

    await prisma.department.update({
      where: { id },
      data: { parentId },
    });
  }
}

async function seedImplicitDepartments(
  prisma: PrismaClient,
  directHeadcountByName: Map<string, number>,
  sortOrderOffset: number,
): Promise<void> {
  for (const [index, [name, directHeadcount]] of [...directHeadcountByName].entries()) {
    const externalId = slugify(name);
    const sortOrder = sortOrderOffset + index;

    await prisma.department.upsert({
      where: { externalId },
      update: { name, parentId: null, directHeadcount, sortOrder },
      create: { externalId, name, parentId: null, directHeadcount, sortOrder },
    });
  }
}

async function seedEmployees(
  prisma: PrismaClient,
  employees: RawEmployee[],
  profiles: RawProfile[],
  positionIdByName: Map<string, string>,
  locationIdByName: Map<string, string>,
  divisionIdByName: Map<string, string>,
  departmentIdByName: Map<string, string>,
): Promise<Map<string, string>> {
  const profileById = new Map(profiles.map((profile) => [profile[0], profile]));
  const employeeIdByExternalId = new Map<string, string>();

  for (const [externalId, fullName, position, department, location, , startsOn] of employees) {
    const profile = profileById.get(externalId);
    const email = profile?.[1] ?? '';
    const workType = profile?.[2] ?? '';
    const division = profile?.[3] ?? '';
    const jobLevel = profile?.[4] ?? '';

    const data = {
      fullName,
      avatarUrl: null,
      hireDate: hireDateFromStartsOn(startsOn),
      isCurrentUser: externalId === CURRENT_USER_EMPLOYEE_ID,
      email: email || null,
      workType: workType ? workTypeByLabel[workType] : null,
      jobLevel: jobLevel ? jobLevelByLabel[jobLevel] : null,
      status: EmployeeStatus.EMPLOYED,
      positionId: position ? (positionIdByName.get(position) ?? null) : null,
      departmentId: department ? (departmentIdByName.get(department) ?? null) : null,
      locationId: location ? (locationIdByName.get(location) ?? null) : null,
      divisionId: division ? (divisionIdByName.get(division) ?? null) : null,
    };

    const record = await prisma.employee.upsert({
      where: { externalId },
      update: data,
      create: { externalId, ...data },
    });
    employeeIdByExternalId.set(externalId, record.id);
  }

  return employeeIdByExternalId;
}

async function seedEmployeeManagers(
  prisma: PrismaClient,
  employees: RawEmployee[],
  employeeIdByExternalId: Map<string, string>,
): Promise<void> {
  for (const [externalId, , , , , managerExternalId] of employees) {
    const id = employeeIdByExternalId.get(externalId);
    if (!id) continue;
    const managerId = managerExternalId ? (employeeIdByExternalId.get(managerExternalId) ?? null) : null;

    await prisma.employee.update({
      where: { id },
      data: { managerId },
    });
  }
}

async function seedDepartmentHeads(
  prisma: PrismaClient,
  departments: RawDepartment[],
  departmentIdByExternalId: Map<string, string>,
  employeeIdByExternalId: Map<string, string>,
): Promise<void> {
  for (const [externalId, , , headExternalId] of departments) {
    if (!headExternalId) continue;
    const id = departmentIdByExternalId.get(externalId);
    const headId = employeeIdByExternalId.get(headExternalId);
    if (!id || !headId) continue;

    await prisma.department.update({
      where: { id },
      data: { headId },
    });
  }
}

async function seedTeams(
  prisma: PrismaClient,
  teams: RawTeam[],
  employeeIdByExternalId: Map<string, string>,
): Promise<Map<string, string>> {
  const teamIdByExternalId = new Map<string, string>();

  for (const [index, [externalId, name, leadExternalId, , memberExternalIds]] of teams.entries()) {
    const leadId = leadExternalId ? (employeeIdByExternalId.get(leadExternalId) ?? null) : null;

    const record = await prisma.team.upsert({
      where: { externalId },
      update: { name, leadId, sortOrder: index },
      create: { externalId, name, leadId, sortOrder: index },
    });
    teamIdByExternalId.set(externalId, record.id);

    for (const memberExternalId of memberExternalIds) {
      const employeeId = employeeIdByExternalId.get(memberExternalId);
      if (!employeeId) continue;

      await prisma.teamMember.upsert({
        where: { teamId_employeeId: { teamId: record.id, employeeId } },
        update: {},
        create: { teamId: record.id, employeeId },
      });
    }
  }

  return teamIdByExternalId;
}

async function seedPrimaryTeams(
  prisma: PrismaClient,
  teams: RawTeam[],
  employeeIdByExternalId: Map<string, string>,
  teamIdByExternalId: Map<string, string>,
): Promise<void> {
  const primaryTeamExternalIdByEmployeeExternalId = new Map<string, string>();

  for (const [externalId, , , , memberExternalIds] of teams) {
    for (const memberExternalId of memberExternalIds) {
      if (!primaryTeamExternalIdByEmployeeExternalId.has(memberExternalId)) {
        primaryTeamExternalIdByEmployeeExternalId.set(memberExternalId, externalId);
      }
    }
  }

  for (const [employeeExternalId, teamExternalId] of primaryTeamExternalIdByEmployeeExternalId) {
    const id = employeeIdByExternalId.get(employeeExternalId);
    const teamId = teamIdByExternalId.get(teamExternalId);
    if (!id || !teamId) continue;

    await prisma.employee.update({
      where: { id },
      data: { teamId },
    });
  }
}

export async function seedPeople(prisma: PrismaClient): Promise<void> {
  const data = loadPeopleForceData();

  const chartDepartmentNames = new Set(data.departments.map(([, , name]) => name));
  const implicitDepartmentHeadcounts = collectImplicitDepartmentHeadcounts(
    data.employees,
    chartDepartmentNames,
  );

  await reconcileLegacyRows(prisma, data, implicitDepartmentHeadcounts);

  const positionIdByName = await seedPositions(prisma, data.catalogues.positions);
  const locationIdByName = await seedLocations(prisma, data.catalogues.locations);
  const divisionIdByName = await seedDivisions(prisma, data.catalogues.divisions);

  const departmentIdByExternalId = await seedChartDepartments(
    prisma,
    data.departments,
    data.departmentNotes.headNamesNotInDirectory,
  );
  await seedDepartmentParents(prisma, data.departments, departmentIdByExternalId);

  await seedImplicitDepartments(prisma, implicitDepartmentHeadcounts, data.departments.length);

  const departmentIdByName = new Map(
    (await prisma.department.findMany()).map((department) => [department.name, department.id]),
  );

  const employeeIdByExternalId = await seedEmployees(
    prisma,
    data.employees,
    data.profiles,
    positionIdByName,
    locationIdByName,
    divisionIdByName,
    departmentIdByName,
  );
  await seedEmployeeManagers(prisma, data.employees, employeeIdByExternalId);

  await seedDepartmentHeads(prisma, data.departments, departmentIdByExternalId, employeeIdByExternalId);
  const teamIdByExternalId = await seedTeams(prisma, data.teams, employeeIdByExternalId);
  await seedPrimaryTeams(prisma, data.teams, employeeIdByExternalId, teamIdByExternalId);
}
