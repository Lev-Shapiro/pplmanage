import type { FilterOptionsDto, PeopleControllerDirectorySort } from '@/api/model';

export const EMPTY_VALUE = 'empty';
export const NOT_EMPTY_VALUE = 'not empty';

export const FILTERABLE_FIELDS = [
  'position',
  'department',
  'division',
  'location',
  'workType',
  'jobLevel',
  'status',
  'manager',
  'team',
] as const;
export type FilterFieldKey = (typeof FILTERABLE_FIELDS)[number];

export const ADD_FILTER_FIELDS = [
  'position',
  'department',
  'departmentLevel',
  'division',
  'location',
  'workType',
  'jobLevel',
  'status',
  'manager',
  'team',
] as const;
export type AddFilterFieldKey = (typeof ADD_FILTER_FIELDS)[number];

export const FIELD_LABEL_KEYS: Record<AddFilterFieldKey, string> = {
  position: 'fieldPosition',
  department: 'fieldDepartment',
  departmentLevel: 'fieldDepartmentLevel',
  division: 'fieldDivision',
  location: 'fieldLocation',
  workType: 'fieldWorkType',
  jobLevel: 'fieldJobLevel',
  status: 'fieldStatus',
  manager: 'fieldManager',
  team: 'fieldTeam',
};

export type DirectoryFilterState = Record<FilterFieldKey, string[]>;

export const EMPTY_FILTER_STATE: DirectoryFilterState = {
  position: [],
  department: [],
  division: [],
  location: [],
  workType: [],
  jobLevel: [],
  status: [],
  manager: [],
  team: [],
};

export function optionsForField(field: FilterFieldKey, options: FilterOptionsDto | undefined): string[] {
  if (!options) return [];
  switch (field) {
    case 'position':
      return options.positions;
    case 'department':
      return [];
    case 'division':
      return options.divisions;
    case 'location':
      return options.locations;
    case 'workType':
      return options.workTypes;
    case 'jobLevel':
      return options.jobLevels;
    case 'status':
      return options.statuses;
    case 'manager':
      return options.managers;
    case 'team':
      return options.teams;
  }
}

export const SORT_FIELD_ORDER: PeopleControllerDirectorySort[] = [
  'fullName',
  'position',
  'department',
  'division',
  'location',
  'manager',
  'startsOn',
];

export const SORT_FIELD_LABEL_KEYS: Record<PeopleControllerDirectorySort, string> = {
  fullName: 'columnFullName',
  position: 'fieldPosition',
  department: 'fieldDepartment',
  division: 'fieldDivision',
  location: 'fieldLocation',
  manager: 'fieldManager',
  startsOn: 'columnStartsOn',
};
