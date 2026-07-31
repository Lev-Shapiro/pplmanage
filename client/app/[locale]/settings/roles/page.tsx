'use client';

import { useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  getRolesControllerFindAllQueryKey,
  useRolesControllerFindAll,
  useRolesControllerRemove,
} from '@/api/roles/roles';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SettingsPageHeader } from '@/components/settings/settings-page-header';
import { RolesTable } from '@/components/settings/roles/roles-table';

export default function RolesPage() {
  const t = useTranslations('Settings.roles');
  const tSettings = useTranslations('Settings');
  const queryClient = useQueryClient();

  const rolesQuery = useRolesControllerFindAll();
  const removeRole = useRolesControllerRemove({
    mutation: {
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: getRolesControllerFindAllQueryKey() }),
    },
  });

  return (
    <div className="flex flex-1 flex-col">
      <SettingsPageHeader
        backHref="/settings"
        backLabel={tSettings('back')}
        title={t('title')}
        className="pb-4"
        actions={
          <>
            <Button variant="ghost" size="icon" icon={MoreHorizontal} aria-label={t('moreActions')} />
            <Button variant="primary" icon={Plus}>
              {t('newRole')}
            </Button>
          </>
        }
      />

      <div className="flex flex-1 flex-col p-6">
        <Card>
          <RolesTable
            roles={rolesQuery.data?.data ?? []}
            onDelete={(role) => removeRole.mutate({ id: role.id })}
          />
        </Card>
      </div>
    </div>
  );
}
