'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { FolderPlus, Plus, Table } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import type { PeopleFieldDto } from '@/api/model';
import {
  getPeopleDataControllerFindTabQueryKey,
  usePeopleDataControllerCreateField,
  usePeopleDataControllerCreateGroup,
  usePeopleDataControllerDeleteField,
  usePeopleDataControllerDeleteGroup,
  usePeopleDataControllerFindTab,
  usePeopleDataControllerUpdateField,
} from '@/api/people-data/people-data';
import { Button } from '@/components/ui/button';
import { SettingsPageHeader } from '@/components/settings/settings-page-header';
import { FieldEditorPanel, type FieldEditorValue } from '@/components/settings/people-data/field-editor-panel';
import { FieldGroupCard } from '@/components/settings/people-data/field-group-card';
import {
  PeopleDataTabs,
  type PeopleDataTab,
} from '@/components/settings/people-data/people-data-tabs';
import { SummaryCard } from '@/components/settings/people-data/summary-card';

const VALID_TABS: PeopleDataTab[] = ['PERSONAL', 'WORK', 'COMPENSATION'];

export default function PeopleDataPage() {
  const t = useTranslations('Settings.peopleData');
  const tSettings = useTranslations('Settings');
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const requestedTab = searchParams.get('tab') as PeopleDataTab | null;
  const tab = requestedTab && VALID_TABS.includes(requestedTab) ? requestedTab : 'PERSONAL';

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingField, setEditingField] = useState<PeopleFieldDto | null>(null);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);

  const tabQuery = usePeopleDataControllerFindTab(tab);
  const result = tabQuery.data?.data;

  function invalidateTab() {
    return queryClient.invalidateQueries({ queryKey: getPeopleDataControllerFindTabQueryKey(tab) });
  }

  const mutationOptions = { mutation: { onSuccess: () => invalidateTab() } };
  const updateField = usePeopleDataControllerUpdateField(mutationOptions);
  const createField = usePeopleDataControllerCreateField(mutationOptions);
  const deleteField = usePeopleDataControllerDeleteField(mutationOptions);
  const createGroup = usePeopleDataControllerCreateGroup(mutationOptions);
  const deleteGroup = usePeopleDataControllerDeleteGroup(mutationOptions);

  function handleSubmitField(value: FieldEditorValue) {
    if (editingField) {
      updateField.mutate({
        id: editingField.id,
        data: {
          name: value.name,
          type: value.type,
          description: value.description,
          options: value.options,
          isRequired: value.isRequired,
        },
      });
    } else if (editingGroupId) {
      createField.mutate({
        data: {
          groupId: editingGroupId,
          name: value.name,
          type: value.type,
          description: value.description,
          options: value.options,
          isRequired: value.isRequired,
        },
      });
    }

    setEditorOpen(false);
  }

  return (
    <div className="flex flex-1 flex-col">
      <SettingsPageHeader
        backHref="/settings"
        backLabel={tSettings('back')}
        title={tSettings('entry.people-data')}
        subtitle={t('subtitle', {
          fields: result?.totalFields ?? 0,
          tables: result?.totalTables ?? 0,
        })}
        actions={
          <>
            <Button
              icon={FolderPlus}
              onClick={() => createGroup.mutate({ data: { tab, name: t('createGroupTitle') } })}
            >
              {t('newGroup')}
            </Button>
            <Button icon={Table} disabled>
              {t('newTable')}
            </Button>
            <Button
              icon={Plus}
              onClick={() => {
                setEditingField(null);
                setEditingGroupId(result?.groups[0]?.id ?? null);
                setEditorOpen(true);
              }}
            >
              {t('newField')}
            </Button>
          </>
        }
      >
        <PeopleDataTabs activeTab={tab} />
      </SettingsPageHeader>

      <div className="flex flex-1 flex-col gap-3 p-6">
        {result && result.summary.length > 0 && <SummaryCard chips={result.summary} />}

        {result?.groups.map((group) => (
          <FieldGroupCard
            key={group.id}
            group={group}
            onToggleField={(field, isEnabled) =>
              updateField.mutate({ id: field.id, data: { isEnabled } })
            }
            onEditField={(field) => {
              setEditingField(field);
              setEditingGroupId(group.id);
              setEditorOpen(true);
            }}
            onDeleteField={(field) => deleteField.mutate({ id: field.id })}
            onReorderField={(fieldId, order) => updateField.mutate({ id: fieldId, data: { order } })}
            onAddField={() => {
              setEditingField(null);
              setEditingGroupId(group.id);
              setEditorOpen(true);
            }}
            onDeleteGroup={() => deleteGroup.mutate({ id: group.id })}
          />
        ))}
      </div>

      <FieldEditorPanel
        open={editorOpen}
        field={editingField}
        onClose={() => setEditorOpen(false)}
        onSubmit={handleSubmitField}
      />
    </div>
  );
}
