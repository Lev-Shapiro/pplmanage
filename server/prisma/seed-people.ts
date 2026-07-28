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

async function seedChartDepartments(
  prisma: PrismaClient,
  departments: RawDepartment[],
  headNamesNotInDirectory: Record<string, string>,
): Promise<void> {
  for (const [index, [id, parentId, name, , directHeadcount]] of departments.entries()) {
    const headName = headNamesNotInDirectory[id] ?? null;

    await prisma.department.upsert({
      where: { id },
      update: { name, parentId, headName, directHeadcount, sortOrder: index },
      create: { id, name, parentId, headName, directHeadcount, sortOrder: index },
    });
  }
}

async function seedImplicitDepartments(
  prisma: PrismaClient,
  employees: RawEmployee[],
  chartDepartmentNames: Set<string>,
  sortOrderOffset: number,
): Promise<void> {
  const directHeadcountByName = new Map<string, number>();

  for (const [, , , department] of employees) {
    if (!department || chartDepartmentNames.has(department)) continue;
    directHeadcountByName.set(department, (directHeadcountByName.get(department) ?? 0) + 1);
  }

  for (const [index, [name, directHeadcount]] of [...directHeadcountByName].entries()) {
    const id = slugify(name);
    const sortOrder = sortOrderOffset + index;

    await prisma.department.upsert({
      where: { id },
      update: { name, parentId: null, directHeadcount, sortOrder },
      create: { id, name, parentId: null, directHeadcount, sortOrder },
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
): Promise<void> {
  const profileById = new Map(profiles.map((profile) => [profile[0], profile]));

  for (const [id, fullName, position, department, location, , startsOn] of employees) {
    const profile = profileById.get(id);
    const email = profile?.[1] ?? '';
    const workType = profile?.[2] ?? '';
    const division = profile?.[3] ?? '';
    const jobLevel = profile?.[4] ?? '';

    const data = {
      fullName,
      avatarUrl: null,
      hireDate: hireDateFromStartsOn(startsOn),
      isCurrentUser: id === CURRENT_USER_EMPLOYEE_ID,
      email: email || null,
      workType: workType ? workTypeByLabel[workType] : null,
      jobLevel: jobLevel ? jobLevelByLabel[jobLevel] : null,
      status: EmployeeStatus.EMPLOYED,
      positionId: position ? (positionIdByName.get(position) ?? null) : null,
      departmentId: department ? (departmentIdByName.get(department) ?? null) : null,
      locationId: location ? (locationIdByName.get(location) ?? null) : null,
      divisionId: division ? (divisionIdByName.get(division) ?? null) : null,
    };

    await prisma.employee.upsert({
      where: { id },
      update: data,
      create: { id, ...data },
    });
  }
}

async function seedEmployeeManagers(prisma: PrismaClient, employees: RawEmployee[]): Promise<void> {
  for (const [id, , , , , managerId] of employees) {
    await prisma.employee.update({
      where: { id },
      data: { managerId: managerId || null },
    });
  }
}

async function seedDepartmentHeads(
  prisma: PrismaClient,
  departments: RawDepartment[],
  rosterIds: Set<string>,
): Promise<void> {
  for (const [id, , , headId] of departments) {
    if (!headId || !rosterIds.has(headId)) continue;

    await prisma.department.update({
      where: { id },
      data: { headId },
    });
  }
}

async function seedTeams(prisma: PrismaClient, teams: RawTeam[]): Promise<void> {
  for (const [index, [id, name, leadId, , memberIds]] of teams.entries()) {
    await prisma.team.upsert({
      where: { id },
      update: { name, leadId: leadId || null, sortOrder: index },
      create: { id, name, leadId: leadId || null, sortOrder: index },
    });

    for (const employeeId of memberIds) {
      await prisma.teamMember.upsert({
        where: { teamId_employeeId: { teamId: id, employeeId } },
        update: {},
        create: { teamId: id, employeeId },
      });
    }
  }
}

async function seedPrimaryTeams(prisma: PrismaClient, teams: RawTeam[]): Promise<void> {
  const primaryTeamIdByEmployeeId = new Map<string, string>();

  for (const [id, , , , memberIds] of teams) {
    for (const employeeId of memberIds) {
      if (!primaryTeamIdByEmployeeId.has(employeeId)) {
        primaryTeamIdByEmployeeId.set(employeeId, id);
      }
    }
  }

  for (const [employeeId, teamId] of primaryTeamIdByEmployeeId) {
    await prisma.employee.update({
      where: { id: employeeId },
      data: { teamId },
    });
  }
}

export async function seedPeople(prisma: PrismaClient): Promise<void> {
  const data = loadPeopleForceData();

  const positionIdByName = await seedPositions(prisma, data.catalogues.positions);
  const locationIdByName = await seedLocations(prisma, data.catalogues.locations);
  const divisionIdByName = await seedDivisions(prisma, data.catalogues.divisions);

  await seedChartDepartments(
    prisma,
    data.departments,
    data.departmentNotes.headNamesNotInDirectory,
  );

  const chartDepartmentNames = new Set(data.departments.map(([, , name]) => name));
  await seedImplicitDepartments(
    prisma,
    data.employees,
    chartDepartmentNames,
    data.departments.length,
  );

  const departmentIdByName = new Map(
    (await prisma.department.findMany()).map((department) => [department.name, department.id]),
  );

  await seedEmployees(
    prisma,
    data.employees,
    data.profiles,
    positionIdByName,
    locationIdByName,
    divisionIdByName,
    departmentIdByName,
  );
  await seedEmployeeManagers(prisma, data.employees);

  const rosterIds = new Set(data.employees.map(([id]) => id));
  await prisma.employee.deleteMany({ where: { id: { notIn: [...rosterIds] } } });

  await seedDepartmentHeads(prisma, data.departments, rosterIds);
  await seedTeams(prisma, data.teams);
  await seedPrimaryTeams(prisma, data.teams);
}
