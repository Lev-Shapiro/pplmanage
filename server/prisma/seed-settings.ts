import { PrismaClient } from '../src/generated/prisma/client';
import {
  PeopleFieldTab,
  PeopleFieldType,
  PermissionAccess,
  RoleType,
} from '../src/generated/prisma/enums';

type FieldGroupSeed = {
  slug: string;
  name: string;
  tab: PeopleFieldTab;
  order: number;
  supportsHistory: boolean;
};

type FieldSeed = {
  name: string;
  type: PeopleFieldType;
  isSystem: boolean;
  isRequired?: boolean;
  description?: string;
};

type PermissionKind = 'toggle' | 'access' | 'multiSelect';

type PermissionCatalogKey = {
  key: string;
  kind: PermissionKind;
};

const FIELD_GROUPS: FieldGroupSeed[] = [
  {
    slug: 'personal',
    name: 'Personal',
    tab: PeopleFieldTab.PERSONAL,
    order: 0,
    supportsHistory: false,
  },
  {
    slug: 'contact',
    name: 'Contact',
    tab: PeopleFieldTab.PERSONAL,
    order: 1,
    supportsHistory: false,
  },
  {
    slug: 'social',
    name: 'Social',
    tab: PeopleFieldTab.PERSONAL,
    order: 2,
    supportsHistory: false,
  },
  {
    slug: 'private',
    name: 'Private',
    tab: PeopleFieldTab.PERSONAL,
    order: 3,
    supportsHistory: false,
  },
  {
    slug: 'project',
    name: 'Project',
    tab: PeopleFieldTab.PERSONAL,
    order: 4,
    supportsHistory: false,
  },
  {
    slug: 'positions',
    name: 'Positions',
    tab: PeopleFieldTab.WORK,
    order: 0,
    supportsHistory: true,
  },
  {
    slug: 'employmentStatus',
    name: 'Employment status',
    tab: PeopleFieldTab.WORK,
    order: 1,
    supportsHistory: true,
  },
  {
    slug: 'compensation',
    name: 'Compensation',
    tab: PeopleFieldTab.COMPENSATION,
    order: 0,
    supportsHistory: false,
  },
];

const FIELDS: Record<string, FieldSeed[]> = {
  personal: [
    { name: 'Employee ID', type: PeopleFieldType.SYSTEM, isSystem: true },
    {
      name: 'Name',
      type: PeopleFieldType.SYSTEM,
      isSystem: true,
      isRequired: true,
    },
    { name: 'Date of birth', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Email', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Personal email', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Gender', type: PeopleFieldType.SYSTEM, isSystem: true },
    {
      name: 'City of residence',
      type: PeopleFieldType.SINGLE_LINE_TEXT,
      isSystem: false,
      description: 'The city the employee currently lives in',
    },
    {
      name: 'Country of residence',
      type: PeopleFieldType.SINGLE_SELECT,
      isSystem: false,
    },
    {
      name: 'Seniority level',
      type: PeopleFieldType.SINGLE_SELECT,
      isSystem: false,
    },
    {
      name: 'English level',
      type: PeopleFieldType.MULTI_SELECT,
      isSystem: false,
    },
    {
      name: 'Language level description',
      type: PeopleFieldType.SINGLE_LINE_TEXT,
      isSystem: false,
    },
  ],
  contact: [
    { name: 'Work phone', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Mobile phone', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Personal phone', type: PeopleFieldType.SYSTEM, isSystem: true },
    {
      name: 'Address',
      type: PeopleFieldType.SINGLE_LINE_TEXT,
      isSystem: false,
    },
  ],
  social: [
    {
      name: 'LinkedIn',
      type: PeopleFieldType.SINGLE_LINE_TEXT,
      isSystem: false,
    },
    {
      name: 'Facebook',
      type: PeopleFieldType.SINGLE_LINE_TEXT,
      isSystem: false,
    },
    {
      name: 'Telegram',
      type: PeopleFieldType.SINGLE_LINE_TEXT,
      isSystem: false,
    },
  ],
  private: [
    {
      name: 'Marital status',
      type: PeopleFieldType.SINGLE_SELECT,
      isSystem: false,
    },
    {
      name: 'Emergency contact',
      type: PeopleFieldType.SINGLE_LINE_TEXT,
      isSystem: false,
    },
    {
      name: 'Emergency phone',
      type: PeopleFieldType.SINGLE_LINE_TEXT,
      isSystem: false,
    },
    {
      name: 'Passport number',
      type: PeopleFieldType.SINGLE_LINE_TEXT,
      isSystem: false,
    },
  ],
  project: [
    { name: 'Project', type: PeopleFieldType.SYSTEM, isSystem: true },
    {
      name: 'Project role',
      type: PeopleFieldType.SINGLE_LINE_TEXT,
      isSystem: false,
    },
  ],
  positions: [
    { name: 'Position', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Job level', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Department', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Division', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Location', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Manager', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Start date', type: PeopleFieldType.SYSTEM, isSystem: true },
  ],
  employmentStatus: [
    { name: 'Work type', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Probation ends', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Work schedule', type: PeopleFieldType.SYSTEM, isSystem: true },
    { name: 'Tenure', type: PeopleFieldType.SYSTEM, isSystem: true },
  ],
  compensation: [
    { name: 'Salary', type: PeopleFieldType.NUMBER, isSystem: false },
    { name: 'Currency', type: PeopleFieldType.SINGLE_SELECT, isSystem: false },
    {
      name: 'Pay frequency',
      type: PeopleFieldType.SINGLE_SELECT,
      isSystem: false,
    },
    { name: 'Bonus', type: PeopleFieldType.NUMBER, isSystem: false },
  ],
};

const SUMMARY_FIELDS = [
  'Email',
  'Work phone',
  'Mobile phone',
  'Start date',
  'Work type',
  'Position',
  'Job level',
  'Department',
  'Division',
  'Location',
  'Tenure',
] as const;

const SYSTEM_ROLES = [
  {
    name: 'Administrators',
    description:
      'Administrators are superusers, they have access to everything and can manage all data',
  },
  {
    name: 'All people',
    description: 'Access rights to view other people in your company',
  },
  {
    name: 'Managers',
    description:
      "Managers' access rights to their direct and indirect reports' data",
  },
  {
    name: 'People about themselves',
    description: "Access rights to people's own data",
  },
  {
    name: 'Team leads',
    description: "Team leads' access rights to their team members' data",
  },
] as const;

const CUSTOM_ROLES = [
  'Accountant',
  'CBDO',
  'C-level',
  'Head',
  'HR',
  'Recruiter',
  'Sales manager',
  'SysAdmin',
  'TechOps',
  'View 360',
] as const;

const CUSTOM_ROLE_MEMBER_COUNTS = new Map<string, number>([
  ['Accountant', 2],
  ['C-level', 1],
  ['Head', 5],
  ['HR', 1],
  ['SysAdmin', 1],
  ['TechOps', 1],
]);

const PERMISSION_CATALOG_KEYS: PermissionCatalogKey[] = [
  { key: 'home.publishAnnouncements', kind: 'toggle' },
  { key: 'home.manageCompanyLinks', kind: 'toggle' },
  { key: 'calendar.access', kind: 'toggle' },
  { key: 'calendar.manageEvents', kind: 'toggle' },
  { key: 'calendar.viewTimeOffRequests', kind: 'toggle' },
  { key: 'calendar.viewBirthdays', kind: 'toggle' },
  { key: 'calendar.viewFirstWorkingDay', kind: 'toggle' },
  { key: 'calendar.viewAnniversaries', kind: 'toggle' },
  { key: 'calendar.viewProbationEnd', kind: 'toggle' },
  { key: 'calendar.viewLastWorkingDay', kind: 'toggle' },
  { key: 'employees.directoryAccess', kind: 'toggle' },
  { key: 'employees.advancedSearch', kind: 'toggle' },
  { key: 'employees.orgChartAccess', kind: 'toggle' },
  { key: 'employees.hire', kind: 'toggle' },
  { key: 'employees.toggleSystemAccess', kind: 'toggle' },
  { key: 'employees.sendInvitations', kind: 'toggle' },
  { key: 'employees.resetPasswords', kind: 'toggle' },
  { key: 'employees.viewTerminated', kind: 'toggle' },
  { key: 'employees.terminate', kind: 'toggle' },
  { key: 'employees.manageOnboarding', kind: 'toggle' },
  { key: 'employees.manageOffboarding', kind: 'toggle' },
  { key: 'employees.manageProbation', kind: 'toggle' },
  { key: 'employees.manageAtsInbox', kind: 'toggle' },
  { key: 'employees.changePhotos', kind: 'toggle' },
  { key: 'employees.delete', kind: 'toggle' },
  { key: 'tasks.create', kind: 'toggle' },
  { key: 'tasks.manageAll', kind: 'toggle' },
  { key: 'knowledgeBase.access', kind: 'toggle' },
  { key: 'knowledgeBase.manageOwn', kind: 'toggle' },
  { key: 'knowledgeBase.manageAll', kind: 'toggle' },
  { key: 'other.manageCompanyRequests', kind: 'toggle' },
  { key: 'other.manageOffers', kind: 'toggle' },
  { key: 'hr.timeOffCalendarAccess', kind: 'toggle' },
  { key: 'hr.approveTimeOff', kind: 'toggle' },
  { key: 'hr.manageTimeOffPolicies', kind: 'toggle' },
  { key: 'hr.manageEmployeeDocuments', kind: 'toggle' },
  { key: 'hr.manageWorkflows', kind: 'toggle' },
  { key: 'hr.manageTeams', kind: 'access' },
  { key: 'hr.manageAssets', kind: 'access' },
  { key: 'reports.createCustom', kind: 'toggle' },
  { key: 'reports.companyReports', kind: 'multiSelect' },
  { key: 'settings.view', kind: 'toggle' },
  { key: 'settings.manageCompanySettings', kind: 'toggle' },
  { key: 'settings.manageRoles', kind: 'toggle' },
  { key: 'settings.manageIntegrations', kind: 'toggle' },
  { key: 'employeeAbsences.balances', kind: 'access' },
  { key: 'employeeAbsences.requests', kind: 'access' },
  { key: 'employeeDocuments.files', kind: 'access' },
  { key: 'employeeWorkflow.processes', kind: 'access' },
  { key: 'employeeOther.assets', kind: 'access' },
  { key: 'employeeOther.notes', kind: 'access' },
];

const ALL_PEOPLE_ENABLED_TOGGLE_KEYS = new Set([
  'calendar.access',
  'calendar.viewBirthdays',
  'calendar.viewAnniversaries',
  'employees.directoryAccess',
  'employees.advancedSearch',
  'employees.orgChartAccess',
  'tasks.create',
  'knowledgeBase.access',
  'hr.timeOffCalendarAccess',
]);

const ALL_PEOPLE_HIDDEN_FIELD_NAMES = new Set([
  'Employee ID',
  'English level',
  'Language level description',
]);

async function seedFieldGroups(
  prisma: PrismaClient,
): Promise<Map<string, string>> {
  const groupIdBySlug = new Map<string, string>();

  for (const group of FIELD_GROUPS) {
    const record = await prisma.peopleFieldGroup.create({
      data: {
        tab: group.tab,
        slug: group.slug,
        name: group.name,
        order: group.order,
        isSystem: true,
        supportsHistory: group.supportsHistory,
      },
    });
    groupIdBySlug.set(group.slug, record.id);
  }

  return groupIdBySlug;
}

async function seedFields(
  prisma: PrismaClient,
  groupIdBySlug: Map<string, string>,
): Promise<Map<string, string>> {
  const fieldIdByName = new Map<string, string>();

  for (const [slug, fields] of Object.entries(FIELDS)) {
    const groupId = groupIdBySlug.get(slug);
    if (!groupId) throw new Error(`Unknown field group slug "${slug}"`);

    for (const [index, field] of fields.entries()) {
      const record = await prisma.peopleField.create({
        data: {
          groupId,
          name: field.name,
          type: field.type,
          description: field.description ?? null,
          isSystem: field.isSystem,
          isRequired: field.isRequired ?? false,
          order: index,
        },
      });
      fieldIdByName.set(field.name, record.id);
    }
  }

  return fieldIdByName;
}

async function seedSummaryFields(
  prisma: PrismaClient,
  fieldIdByName: Map<string, string>,
): Promise<void> {
  for (const [index, name] of SUMMARY_FIELDS.entries()) {
    const fieldId = fieldIdByName.get(name);
    if (!fieldId) {
      throw new Error(
        `Summary chip "${name}" does not resolve to a seeded field`,
      );
    }

    await prisma.profileSummaryField.create({
      data: { fieldId, order: index },
    });
  }
}

async function seedRoles(prisma: PrismaClient): Promise<Map<string, string>> {
  const roleIdByName = new Map<string, string>();
  let order = 0;

  for (const role of SYSTEM_ROLES) {
    const record = await prisma.role.create({
      data: {
        name: role.name,
        description: role.description,
        type: RoleType.SYSTEM,
        order,
      },
    });
    roleIdByName.set(role.name, record.id);
    order += 1;
  }

  for (const name of CUSTOM_ROLES) {
    const record = await prisma.role.create({
      data: { name, description: null, type: RoleType.CUSTOM, order },
    });
    roleIdByName.set(name, record.id);
    order += 1;
  }

  return roleIdByName;
}

async function seedRoleMembership(
  prisma: PrismaClient,
  roleIdByName: Map<string, string>,
): Promise<void> {
  const employeesByName = await prisma.employee.findMany({
    orderBy: { fullName: 'asc' },
    select: { id: true },
  });
  const employeesById = await prisma.employee.findMany({
    orderBy: { id: 'asc' },
    select: { id: true },
  });
  const managers = await prisma.employee.findMany({
    where: { managerId: { not: null } },
    select: { managerId: true },
  });
  const teamLeads = await prisma.team.findMany({
    where: { leadId: { not: null } },
    select: { leadId: true },
  });

  const managerIds = new Set(
    managers.map((employee) => employee.managerId as string),
  );
  const teamLeadIds = new Set(teamLeads.map((team) => team.leadId as string));

  const allPeopleRoleId = roleIdByName.get('All people')!;
  const aboutSelfRoleId = roleIdByName.get('People about themselves')!;
  const managersRoleId = roleIdByName.get('Managers')!;
  const teamLeadsRoleId = roleIdByName.get('Team leads')!;
  const administratorsRoleId = roleIdByName.get('Administrators')!;

  const memberships: { employeeId: string; roleId: string }[] = [];

  for (const employee of employeesByName) {
    memberships.push({ employeeId: employee.id, roleId: allPeopleRoleId });
    memberships.push({ employeeId: employee.id, roleId: aboutSelfRoleId });
    if (managerIds.has(employee.id)) {
      memberships.push({ employeeId: employee.id, roleId: managersRoleId });
    }
    if (teamLeadIds.has(employee.id)) {
      memberships.push({ employeeId: employee.id, roleId: teamLeadsRoleId });
    }
  }

  for (const employee of employeesByName.slice(0, 2)) {
    memberships.push({ employeeId: employee.id, roleId: administratorsRoleId });
  }

  for (const [roleName, count] of CUSTOM_ROLE_MEMBER_COUNTS) {
    const roleId = roleIdByName.get(roleName)!;
    for (const employee of employeesById.slice(0, count)) {
      memberships.push({ employeeId: employee.id, roleId });
    }
  }

  await prisma.employeeRole.createMany({ data: memberships });
}

async function seedRolePermissions(
  prisma: PrismaClient,
  roleIdByName: Map<string, string>,
): Promise<void> {
  const rows: {
    roleId: string;
    key: string;
    enabled: boolean | null;
    access: PermissionAccess | null;
    values: string[];
  }[] = [];

  for (const [roleName, roleId] of roleIdByName) {
    const isAdministrators = roleName === 'Administrators';
    const isAllPeople = roleName === 'All people';

    for (const { key, kind } of PERMISSION_CATALOG_KEYS) {
      if (kind === 'toggle') {
        const enabled =
          isAdministrators ||
          (isAllPeople && ALL_PEOPLE_ENABLED_TOGGLE_KEYS.has(key));
        rows.push({ roleId, key, enabled, access: null, values: [] });
        continue;
      }

      if (kind === 'access') {
        let access: PermissionAccess = PermissionAccess.NONE;
        if (isAdministrators) access = PermissionAccess.EDIT;
        else if (isAllPeople && key === 'hr.manageTeams')
          access = PermissionAccess.VIEW;
        rows.push({ roleId, key, enabled: null, access, values: [] });
        continue;
      }

      rows.push({ roleId, key, enabled: null, access: null, values: [] });
    }
  }

  await prisma.rolePermission.createMany({ data: rows });
}

async function seedRoleFieldPermissions(
  prisma: PrismaClient,
  roleIdByName: Map<string, string>,
  fieldIdByName: Map<string, string>,
): Promise<void> {
  const rows: { roleId: string; fieldId: string; access: PermissionAccess }[] =
    [];

  for (const [roleName, roleId] of roleIdByName) {
    for (const [fieldName, fieldId] of fieldIdByName) {
      let access: PermissionAccess = PermissionAccess.NONE;
      if (roleName === 'Administrators') {
        access = PermissionAccess.EDIT;
      } else if (roleName === 'All people') {
        access = ALL_PEOPLE_HIDDEN_FIELD_NAMES.has(fieldName)
          ? PermissionAccess.NONE
          : PermissionAccess.VIEW;
      }
      rows.push({ roleId, fieldId, access });
    }
  }

  await prisma.roleFieldPermission.createMany({ data: rows });
}

export async function seedSettings(prisma: PrismaClient): Promise<void> {
  await prisma.roleFieldPermission.deleteMany({});
  await prisma.rolePermission.deleteMany({});
  await prisma.employeeRole.deleteMany({});
  await prisma.profileSummaryField.deleteMany({});
  await prisma.peopleField.deleteMany({});
  await prisma.role.deleteMany({});
  await prisma.peopleFieldGroup.deleteMany({});

  const groupIdBySlug = await seedFieldGroups(prisma);
  const fieldIdByName = await seedFields(prisma, groupIdBySlug);
  await seedSummaryFields(prisma, fieldIdByName);

  const roleIdByName = await seedRoles(prisma);
  await seedRoleMembership(prisma, roleIdByName);
  await seedRolePermissions(prisma, roleIdByName);
  await seedRoleFieldPermissions(prisma, roleIdByName, fieldIdByName);
}
