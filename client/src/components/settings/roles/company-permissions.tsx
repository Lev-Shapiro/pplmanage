'use client';

import { useTranslations } from 'next-intl';
import {
  PermissionCatalogItemDtoKind,
  type PermissionCatalogItemDto,
  type PermissionCatalogSectionDto,
} from '@/api/model';
import { Checkbox } from '@/components/ui/checkbox';
import { Select } from '@/components/ui/select';
import { cn } from '@/shared/cn';
import { AccessControl, type AccessValue } from './access-control';
import type { PermissionValue } from './use-role-permissions';

export interface CompanyPermissionsProps {
  section: PermissionCatalogSectionDto;
  permissions: Record<string, PermissionValue>;
  onToggle: (key: string, enabled: boolean) => void;
  onAccessChange: (key: string, access: AccessValue) => void;
  onValuesChange: (key: string, values: string[]) => void;
}

export function CompanyPermissions({
  section,
  permissions,
  onToggle,
  onAccessChange,
  onValuesChange,
}: CompanyPermissionsProps) {
  const t = useTranslations('Settings.roles');

  return (
    <div className="flex flex-1 flex-col gap-5">
      {section.groups.map((group) => (
        <div key={group.key} className="flex flex-col gap-2">
          {group.hasHeading && (
            <h3 className="text-sm font-semibold text-ink">{t(`groupHeading.${group.key}`)}</h3>
          )}
          {group.items.map((item) => (
            <PermissionItem
              key={item.key}
              item={item}
              permissions={permissions}
              onToggle={onToggle}
              onAccessChange={onAccessChange}
              onValuesChange={onValuesChange}
              isDisabled={false}
              depth={0}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

interface PermissionItemProps {
  item: PermissionCatalogItemDto;
  permissions: Record<string, PermissionValue>;
  onToggle: (key: string, enabled: boolean) => void;
  onAccessChange: (key: string, access: AccessValue) => void;
  onValuesChange: (key: string, values: string[]) => void;
  isDisabled: boolean;
  depth: number;
}

function PermissionItem({
  item,
  permissions,
  onToggle,
  onAccessChange,
  onValuesChange,
  isDisabled,
  depth,
}: PermissionItemProps) {
  const tPermissions = useTranslations('Permissions');
  const value = permissions[item.key];
  const descriptionKey = `${item.key}.description`;
  const description = tPermissions.has(descriptionKey) ? tPermissions(descriptionKey) : undefined;
  const label = tPermissions(`${item.key}.label`);

  if (item.kind === PermissionCatalogItemDtoKind.access) {
    return (
      <div className={cn('flex items-center justify-between gap-3', depth > 0 && 'pl-6')}>
        <span className="text-sm text-ink">{label}</span>
        <AccessControl
          label={label}
          value={value?.access ?? 'NONE'}
          onChange={(access) => onAccessChange(item.key, access)}
        />
      </div>
    );
  }

  if (item.kind === PermissionCatalogItemDtoKind.multiSelect) {
    return (
      <div className={cn('flex flex-col gap-1', depth > 0 && 'pl-6')}>
        <span className="text-sm text-ink">{label}</span>
        {description && <span className="text-[13px] text-muted">{description}</span>}
        <Select
          id={`permission-${item.key}`}
          label={label}
          multiple
          value={value?.values[0] ?? ''}
          onChange={(next) => onValuesChange(item.key, next ? [next] : [])}
          options={(item.options ?? []).map((option) => ({ value: option, label: option }))}
        />
      </div>
    );
  }

  const isChecked = value?.enabled ?? false;

  return (
    <div className={cn('flex flex-col gap-2', depth > 0 && 'pl-6')}>
      <Checkbox
        label={label}
        description={description}
        checked={isChecked}
        disabled={isDisabled}
        onCheckedChange={(checked) => onToggle(item.key, checked)}
      />
      {item.children?.map((child) => (
        <PermissionItem
          key={child.key}
          item={child}
          permissions={permissions}
          onToggle={onToggle}
          onAccessChange={onAccessChange}
          onValuesChange={onValuesChange}
          isDisabled={isDisabled || !isChecked}
          depth={depth + 1}
        />
      ))}
    </div>
  );
}
