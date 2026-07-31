'use client';

import { useState } from 'react';
import type {
  PermissionCatalogDto,
  PermissionCatalogItemDto,
  RoleDetailDto,
  SavePermissionsDto,
} from '@/api/model';
import type { AccessValue } from './access-control';

export interface PermissionValue {
  enabled: boolean | null;
  access: AccessValue | null;
  values: string[];
}

export interface RolePermissionsState {
  permissions: Record<string, PermissionValue>;
  fieldPermissions: Record<string, AccessValue>;
}

function collectItems(items: PermissionCatalogItemDto[]): PermissionCatalogItemDto[] {
  return items.flatMap((item) => [item, ...collectItems(item.children ?? [])]);
}

function catalogItems(catalog: PermissionCatalogDto | undefined): PermissionCatalogItemDto[] {
  if (!catalog) return [];
  return [
    ...catalog.company.flatMap((section) =>
      section.groups.flatMap((group) => collectItems(group.items)),
    ),
    ...catalog.employee.flatMap((section) => collectItems(section.items)),
  ];
}

function descendantKeys(item: PermissionCatalogItemDto): string[] {
  return collectItems(item.children ?? []).map((child) => child.key);
}

function snapshotOf(detail: RoleDetailDto): RolePermissionsState {
  const permissions: Record<string, PermissionValue> = {};
  for (const permission of detail.permissions) {
    permissions[permission.key] = {
      enabled: permission.enabled,
      access: permission.access,
      values: permission.values,
    };
  }

  const fieldPermissions: Record<string, AccessValue> = {};
  for (const fieldPermission of detail.fieldPermissions) {
    fieldPermissions[fieldPermission.fieldId] = fieldPermission.access;
  }

  return { permissions, fieldPermissions };
}

export function useRolePermissions(
  detail: RoleDetailDto | undefined,
  catalog: PermissionCatalogDto | undefined,
) {
  const [state, setState] = useState<RolePermissionsState>({
    permissions: {},
    fieldPermissions: {},
  });
  const [loadedDetail, setLoadedDetail] = useState<RoleDetailDto | undefined>(undefined);

  if (detail && loadedDetail !== detail) {
    setLoadedDetail(detail);
    setState(snapshotOf(detail));
  }

  function setToggle(key: string, enabled: boolean) {
    setState((current) => {
      const permissions = {
        ...current.permissions,
        [key]: { ...current.permissions[key], enabled, access: null, values: [] },
      };

      if (!enabled) {
        const item = catalogItems(catalog).find((candidate) => candidate.key === key);
        for (const childKey of item ? descendantKeys(item) : []) {
          permissions[childKey] = { ...permissions[childKey], enabled: false };
        }
      }

      return { ...current, permissions };
    });
  }

  function setAccess(key: string, access: AccessValue) {
    setState((current) => ({
      ...current,
      permissions: {
        ...current.permissions,
        [key]: { ...current.permissions[key], enabled: null, access, values: [] },
      },
    }));
  }

  function setValues(key: string, values: string[]) {
    setState((current) => ({
      ...current,
      permissions: {
        ...current.permissions,
        [key]: { ...current.permissions[key], enabled: null, access: null, values },
      },
    }));
  }

  function setFieldAccess(fieldId: string, access: AccessValue) {
    setState((current) => ({
      ...current,
      fieldPermissions: { ...current.fieldPermissions, [fieldId]: access },
    }));
  }

  function setGroupAccess(fieldIds: string[], access: AccessValue) {
    setState((current) => {
      const fieldPermissions = { ...current.fieldPermissions };
      for (const fieldId of fieldIds) {
        fieldPermissions[fieldId] = access;
      }
      return { ...current, fieldPermissions };
    });
  }

  function reset() {
    if (detail) {
      setState(snapshotOf(detail));
    }
  }

  function toSaveDto(): SavePermissionsDto {
    return {
      permissions: Object.entries(state.permissions).map(([key, value]) => ({
        key,
        enabled: value.enabled,
        access: value.access,
        values: value.values,
      })),
      fieldPermissions: Object.entries(state.fieldPermissions).map(([fieldId, access]) => ({
        fieldId,
        access,
      })),
    };
  }

  return { state, setToggle, setAccess, setValues, setFieldAccess, setGroupAccess, reset, toSaveDto };
}
