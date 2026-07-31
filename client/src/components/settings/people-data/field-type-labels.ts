import { PeopleFieldDtoType } from '@/api/model';

const TYPE_LABEL_KEYS: Record<PeopleFieldDtoType, string> = {
  [PeopleFieldDtoType.SYSTEM]: 'typeSystem',
  [PeopleFieldDtoType.SINGLE_LINE_TEXT]: 'typeSingleLineText',
  [PeopleFieldDtoType.MULTI_LINE_TEXT]: 'typeMultiLineText',
  [PeopleFieldDtoType.SINGLE_SELECT]: 'typeSingleSelect',
  [PeopleFieldDtoType.MULTI_SELECT]: 'typeMultiSelect',
  [PeopleFieldDtoType.DATE]: 'typeDate',
  [PeopleFieldDtoType.NUMBER]: 'typeNumber',
};

export const EDITABLE_FIELD_TYPES = [
  PeopleFieldDtoType.SINGLE_LINE_TEXT,
  PeopleFieldDtoType.MULTI_LINE_TEXT,
  PeopleFieldDtoType.SINGLE_SELECT,
  PeopleFieldDtoType.MULTI_SELECT,
  PeopleFieldDtoType.DATE,
  PeopleFieldDtoType.NUMBER,
] as const;

export const SELECT_FIELD_TYPES: PeopleFieldDtoType[] = [
  PeopleFieldDtoType.SINGLE_SELECT,
  PeopleFieldDtoType.MULTI_SELECT,
];

export function fieldTypeLabelKey(type: PeopleFieldDtoType): string {
  return TYPE_LABEL_KEYS[type];
}
