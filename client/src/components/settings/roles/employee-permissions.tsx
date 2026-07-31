'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { EmployeePermissionSectionDto, PeopleFieldGroupDto } from '@/api/model';
import { usePeopleDataControllerFindTab } from '@/api/people-data/people-data';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { AccessControl, type AccessValue } from './access-control';
import type { PermissionValue } from './use-role-permissions';

export interface EmployeePermissionsProps {
  section: EmployeePermissionSectionDto;
  permissions: Record<string, PermissionValue>;
  fieldPermissions: Record<string, AccessValue>;
  onAccessChange: (key: string, access: AccessValue) => void;
  onToggle: (key: string, enabled: boolean) => void;
  onFieldAccessChange: (fieldId: string, access: AccessValue) => void;
  onGroupAccessChange: (fieldIds: string[], access: AccessValue) => void;
}

export function EmployeePermissions({
  section,
  permissions,
  fieldPermissions,
  onAccessChange,
  onToggle,
  onFieldAccessChange,
  onGroupAccessChange,
}: EmployeePermissionsProps) {
  const tPermissions = useTranslations('Permissions');
  const tabQuery = usePeopleDataControllerFindTab(section.tab ?? 'PERSONAL', {
    query: { enabled: section.tab !== null },
  });

  if (section.tab === null) {
    return (
      <div className="flex flex-1 flex-col gap-3">
        {section.items.map((item) => {
          const label = tPermissions(`${item.key}.label`);

          return (
            <div key={item.key} className="flex items-center justify-between gap-3">
              <span className="text-sm text-ink">{label}</span>
              <AccessControl
                label={label}
                value={permissions[item.key]?.access ?? 'NONE'}
                onChange={(access) => onAccessChange(item.key, access)}
              />
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      {(tabQuery.data?.data.groups ?? []).map((group) => (
        <FieldGroupPermissions
          key={group.id}
          group={group}
          fieldPermissions={fieldPermissions}
          showHistory={permissions[`fieldGroupHistory:${group.slug}`]?.enabled ?? false}
          onHistoryChange={(enabled) => onToggle(`fieldGroupHistory:${group.slug}`, enabled)}
          onFieldAccessChange={onFieldAccessChange}
          onGroupAccessChange={onGroupAccessChange}
        />
      ))}
    </div>
  );
}

interface FieldGroupPermissionsProps {
  group: PeopleFieldGroupDto;
  fieldPermissions: Record<string, AccessValue>;
  showHistory: boolean;
  onHistoryChange: (enabled: boolean) => void;
  onFieldAccessChange: (fieldId: string, access: AccessValue) => void;
  onGroupAccessChange: (fieldIds: string[], access: AccessValue) => void;
}

function FieldGroupPermissions({
  group,
  fieldPermissions,
  showHistory,
  onHistoryChange,
  onFieldAccessChange,
  onGroupAccessChange,
}: FieldGroupPermissionsProps) {
  const t = useTranslations('Settings.roles');
  const tPeopleData = useTranslations('Settings.peopleData');
  const [isExpanded, setIsExpanded] = useState(false);

  const fieldIds = group.fields.map((field) => field.id);
  const accessValues = fieldIds.map((fieldId) => fieldPermissions[fieldId] ?? 'NONE');
  const isCustom = accessValues.some((access) => access !== accessValues[0]);

  return (
    <Card>
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => setIsExpanded((value) => !value)}
          aria-expanded={isExpanded}
          className="flex-1 text-left text-sm font-semibold text-ink"
        >
          {group.name}
        </button>

        <AccessControl
          label={group.name}
          showCustom
          isCustom={isCustom}
          value={accessValues[0] ?? 'NONE'}
          onChange={(access) => onGroupAccessChange(fieldIds, access)}
        />

        <button
          type="button"
          aria-label={isExpanded ? tPeopleData('collapseGroup') : tPeopleData('expandGroup')}
          onClick={() => setIsExpanded((value) => !value)}
          className="text-muted hover:text-ink"
        >
          {isExpanded ? (
            <ChevronUp size={16} aria-hidden="true" />
          ) : (
            <ChevronDown size={16} aria-hidden="true" />
          )}
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-border px-4 py-3">
          <p className="mb-2 text-sm font-semibold text-ink">{tPeopleData('fields')}</p>
          <div className="rounded-[6px] border border-border">
            {group.fields.map((field) => (
              <div
                key={field.id}
                className="flex items-center justify-between gap-3 border-b border-border px-3 py-2 last:border-b-0"
              >
                <span className="text-sm text-ink">{field.name}</span>
                <AccessControl
                  label={field.name}
                  value={fieldPermissions[field.id] ?? 'NONE'}
                  onChange={(access) => onFieldAccessChange(field.id, access)}
                />
              </div>
            ))}
          </div>

          {group.supportsHistory && (
            <div className="mt-3">
              <Checkbox
                label={t('showHistory')}
                description={t('showHistoryInfo')}
                checked={showHistory}
                onCheckedChange={onHistoryChange}
              />
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
