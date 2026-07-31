'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PermissionCatalogDto, RoleDetailDto } from '@/api/model';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SettingsSubNav } from '@/components/settings/settings-sub-nav';
import { CompanyPermissions } from './company-permissions';
import { EmployeePermissions } from './employee-permissions';
import { useRolePermissions } from './use-role-permissions';

type EditorTab = 'company' | 'employees';

export interface RoleEditorProps {
  detail: RoleDetailDto | undefined;
  catalog: PermissionCatalogDto | undefined;
  onSave: (dto: ReturnType<ReturnType<typeof useRolePermissions>['toSaveDto']>) => void;
  isSaving: boolean;
}

export function RoleEditor({ detail, catalog, onSave, isSaving }: RoleEditorProps) {
  const t = useTranslations('Settings.roles');
  const tSettings = useTranslations('Settings');
  const permissions = useRolePermissions(detail, catalog);

  const [tab, setTab] = useState<EditorTab>('company');
  const [companySection, setCompanySection] = useState('general');
  const [employeeSection, setEmployeeSection] = useState('personal');

  const companySections = catalog?.company ?? [];
  const employeeSections = catalog?.employee ?? [];
  const activeCompanySection =
    companySections.find((section) => section.key === companySection) ?? companySections[0];
  const activeEmployeeSection =
    employeeSections.find((section) => section.key === employeeSection) ?? employeeSections[0];

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col p-6">
        <Card className="flex flex-1 flex-col gap-4 p-4">
          <div className="flex items-center gap-2">
            {(['company', 'employees'] as EditorTab[]).map((candidate) => (
              <button
                key={candidate}
                type="button"
                onClick={() => setTab(candidate)}
                aria-current={tab === candidate ? 'true' : undefined}
                className={
                  tab === candidate
                    ? 'rounded-[6px] bg-canvas px-3 py-2 text-sm font-semibold text-ink'
                    : 'rounded-[6px] px-3 py-2 text-sm text-muted hover:text-ink'
                }
              >
                {candidate === 'company' ? t('tabCompany') : t('tabEmployees')}
              </button>
            ))}
          </div>

          <p className="text-sm text-ink">
            {tab === 'company' ? t('companyDescription') : t('employeesDescription')}
          </p>

          <div className="flex flex-col gap-4 sm:flex-row">
            {tab === 'company' ? (
              <>
                <SettingsSubNav
                  label={t('tabCompany')}
                  items={companySections.map((section) => ({
                    key: section.key,
                    label: t(`section.${section.key}`),
                  }))}
                  activeKey={activeCompanySection?.key ?? ''}
                  onSelect={setCompanySection}
                />
                {activeCompanySection && (
                  <CompanyPermissions
                    section={activeCompanySection}
                    permissions={permissions.state.permissions}
                    onToggle={permissions.setToggle}
                    onAccessChange={permissions.setAccess}
                    onValuesChange={permissions.setValues}
                  />
                )}
              </>
            ) : (
              <>
                <SettingsSubNav
                  label={t('tabEmployees')}
                  items={employeeSections.map((section) => ({
                    key: section.key,
                    label: t(`section.${section.key}`),
                  }))}
                  activeKey={activeEmployeeSection?.key ?? ''}
                  onSelect={setEmployeeSection}
                />
                {activeEmployeeSection && (
                  <EmployeePermissions
                    section={activeEmployeeSection}
                    permissions={permissions.state.permissions}
                    fieldPermissions={permissions.state.fieldPermissions}
                    onAccessChange={permissions.setAccess}
                    onToggle={permissions.setToggle}
                    onFieldAccessChange={permissions.setFieldAccess}
                    onGroupAccessChange={permissions.setGroupAccess}
                  />
                )}
              </>
            )}
          </div>
        </Card>
      </div>

      <div className="sticky bottom-0 flex items-center justify-between border-t border-border bg-surface px-6 py-3">
        <Button size="lg" onClick={permissions.reset}>
          {tSettings('cancel')}
        </Button>
        <Button
          variant="primary"
          size="lg"
          disabled={isSaving}
          onClick={() => onSave(permissions.toSaveDto())}
        >
          {tSettings('save')}
          <Check size={16} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
