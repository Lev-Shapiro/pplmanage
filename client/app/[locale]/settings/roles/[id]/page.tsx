'use client';

import { use } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { SavePermissionsDto } from '@/api/model';
import {
  getRolesControllerFindOneQueryKey,
  useRolesControllerFindOne,
  useRolesControllerGetCatalog,
  useRolesControllerSavePermissions,
} from '@/api/roles/roles';
import { SettingsPageHeader } from '@/components/settings/settings-page-header';
import { RoleEditor } from '@/components/settings/roles/role-editor';

export interface RoleDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function RoleDetailPage({ params }: RoleDetailPageProps) {
  const { id } = use(params);
  const tSettings = useTranslations('Settings');
  const queryClient = useQueryClient();

  const roleQuery = useRolesControllerFindOne(id);
  const catalogQuery = useRolesControllerGetCatalog();
  const savePermissions = useRolesControllerSavePermissions({
    mutation: {
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: getRolesControllerFindOneQueryKey(id) }),
    },
  });

  const detail = roleQuery.data?.data;

  function handleSave(dto: SavePermissionsDto) {
    savePermissions.mutate({ id, data: dto });
  }

  return (
    <div className="flex flex-1 flex-col">
      <SettingsPageHeader
        backHref="/settings/roles"
        backLabel={tSettings('back')}
        title={detail?.name ?? ''}
        subtitle={detail?.description ?? undefined}
        className="pb-4"
      />

      <RoleEditor
        detail={detail}
        catalog={catalogQuery.data?.data}
        onSave={handleSave}
        isSaving={savePermissions.isPending}
      />
    </div>
  );
}
