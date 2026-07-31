export type PermissionKind = 'toggle' | 'access' | 'multiSelect';

export interface PermissionCatalogItem {
  key: string;
  kind: PermissionKind;
  children?: PermissionCatalogItem[];
}

export interface PermissionCatalogGroup {
  key: string;
  hasHeading: boolean;
  items: PermissionCatalogItem[];
}

export interface PermissionCatalogSection {
  key: string;
  groups: PermissionCatalogGroup[];
}

export interface EmployeePermissionSection {
  key: string;
  tab: 'PERSONAL' | 'WORK' | 'COMPENSATION' | null;
  items: PermissionCatalogItem[];
}

export const COMPANY_PERMISSION_CATALOG: PermissionCatalogSection[] = [
  {
    key: 'general',
    groups: [
      {
        key: 'homePage',
        hasHeading: true,
        items: [
          { key: 'home.publishAnnouncements', kind: 'toggle' },
          { key: 'home.manageCompanyLinks', kind: 'toggle' },
        ],
      },
      {
        key: 'calendar',
        hasHeading: true,
        items: [
          {
            key: 'calendar.access',
            kind: 'toggle',
            children: [
              { key: 'calendar.manageEvents', kind: 'toggle' },
              { key: 'calendar.viewTimeOffRequests', kind: 'toggle' },
              { key: 'calendar.viewBirthdays', kind: 'toggle' },
              { key: 'calendar.viewFirstWorkingDay', kind: 'toggle' },
              { key: 'calendar.viewAnniversaries', kind: 'toggle' },
              { key: 'calendar.viewProbationEnd', kind: 'toggle' },
              { key: 'calendar.viewLastWorkingDay', kind: 'toggle' },
            ],
          },
        ],
      },
      {
        key: 'employees',
        hasHeading: true,
        items: [
          {
            key: 'employees.directoryAccess',
            kind: 'toggle',
            children: [{ key: 'employees.advancedSearch', kind: 'toggle' }],
          },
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
        ],
      },
      {
        key: 'tasks',
        hasHeading: true,
        items: [
          {
            key: 'tasks.create',
            kind: 'toggle',
            children: [{ key: 'tasks.manageAll', kind: 'toggle' }],
          },
        ],
      },
      {
        key: 'knowledgeBase',
        hasHeading: true,
        items: [
          { key: 'knowledgeBase.access', kind: 'toggle' },
          { key: 'knowledgeBase.manageOwn', kind: 'toggle' },
          { key: 'knowledgeBase.manageAll', kind: 'toggle' },
        ],
      },
      {
        key: 'other',
        hasHeading: true,
        items: [
          { key: 'other.manageCompanyRequests', kind: 'toggle' },
          { key: 'other.manageOffers', kind: 'toggle' },
        ],
      },
    ],
  },
  {
    key: 'hr',
    groups: [
      {
        key: 'hr',
        hasHeading: false,
        items: [
          {
            key: 'hr.timeOffCalendarAccess',
            kind: 'toggle',
            children: [{ key: 'hr.approveTimeOff', kind: 'toggle' }],
          },
          { key: 'hr.manageTimeOffPolicies', kind: 'toggle' },
          { key: 'hr.manageEmployeeDocuments', kind: 'toggle' },
          { key: 'hr.manageWorkflows', kind: 'toggle' },
          { key: 'hr.manageTeams', kind: 'access' },
          { key: 'hr.manageAssets', kind: 'access' },
        ],
      },
    ],
  },
  {
    key: 'reports',
    groups: [
      {
        key: 'reports',
        hasHeading: false,
        items: [
          { key: 'reports.createCustom', kind: 'toggle' },
          { key: 'reports.companyReports', kind: 'multiSelect' },
        ],
      },
    ],
  },
  {
    key: 'settings',
    groups: [
      {
        key: 'settings',
        hasHeading: false,
        items: [
          { key: 'settings.view', kind: 'toggle' },
          { key: 'settings.manageCompanySettings', kind: 'toggle' },
          { key: 'settings.manageRoles', kind: 'toggle' },
          { key: 'settings.manageIntegrations', kind: 'toggle' },
        ],
      },
    ],
  },
];

export const EMPLOYEE_PERMISSION_SECTIONS: EmployeePermissionSection[] = [
  { key: 'personal', tab: 'PERSONAL', items: [] },
  { key: 'work', tab: 'WORK', items: [] },
  { key: 'compensation', tab: 'COMPENSATION', items: [] },
  {
    key: 'absences',
    tab: null,
    items: [
      { key: 'employeeAbsences.balances', kind: 'access' },
      { key: 'employeeAbsences.requests', kind: 'access' },
    ],
  },
  {
    key: 'documents',
    tab: null,
    items: [{ key: 'employeeDocuments.files', kind: 'access' }],
  },
  {
    key: 'workflow',
    tab: null,
    items: [{ key: 'employeeWorkflow.processes', kind: 'access' }],
  },
  {
    key: 'other',
    tab: null,
    items: [
      { key: 'employeeOther.assets', kind: 'access' },
      { key: 'employeeOther.notes', kind: 'access' },
    ],
  },
];

const itemsByKey = new Map<string, PermissionCatalogItem>();
const childKeysByKey = new Map<string, string[]>();

function indexItem(item: PermissionCatalogItem): string[] {
  itemsByKey.set(item.key, item);

  const descendantKeys: string[] = [];
  for (const child of item.children ?? []) {
    descendantKeys.push(child.key, ...indexItem(child));
  }

  childKeysByKey.set(item.key, descendantKeys);
  return descendantKeys;
}

for (const section of COMPANY_PERMISSION_CATALOG) {
  for (const group of section.groups) {
    for (const item of group.items) {
      indexItem(item);
    }
  }
}

for (const section of EMPLOYEE_PERMISSION_SECTIONS) {
  for (const item of section.items) {
    indexItem(item);
  }
}

const allKeys = [...itemsByKey.keys()];

export function allPermissionKeys(): string[] {
  return allKeys;
}

export function findCatalogItem(
  key: string,
): PermissionCatalogItem | undefined {
  return itemsByKey.get(key);
}

export function childKeysOf(key: string): string[] {
  return childKeysByKey.get(key) ?? [];
}
