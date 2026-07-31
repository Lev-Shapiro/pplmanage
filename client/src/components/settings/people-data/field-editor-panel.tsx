'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { PeopleFieldDtoType, type PeopleFieldDto } from '@/api/model';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select } from '@/components/ui/select';
import { SidePanel } from '@/components/ui/side-panel';
import { EDITABLE_FIELD_TYPES, SELECT_FIELD_TYPES, fieldTypeLabelKey } from './field-type-labels';

export interface FieldEditorValue {
  name: string;
  type: PeopleFieldDtoType;
  description: string;
  options: string[];
  isRequired: boolean;
}

export interface FieldEditorPanelProps {
  open: boolean;
  field: PeopleFieldDto | null;
  onClose: () => void;
  onSubmit: (value: FieldEditorValue) => void;
}

const EMPTY_VALUE: FieldEditorValue = {
  name: '',
  type: PeopleFieldDtoType.SINGLE_LINE_TEXT,
  description: '',
  options: [],
  isRequired: false,
};

export function FieldEditorPanel({ open, field, onClose, onSubmit }: FieldEditorPanelProps) {
  const t = useTranslations('Settings.peopleData');
  const tSettings = useTranslations('Settings');
  const [value, setValue] = useState<FieldEditorValue>(EMPTY_VALUE);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  const editingKey = open ? (field?.id ?? 'new') : null;
  if (loadedFor !== editingKey) {
    setLoadedFor(editingKey);
    setValue(
      field && open
        ? {
            name: field.name,
            type: field.type,
            description: field.description ?? '',
            options: field.options,
            isRequired: field.isRequired,
          }
        : EMPTY_VALUE,
    );
  }

  const isSystemField = field?.isSystem ?? false;
  const showOptions = SELECT_FIELD_TYPES.includes(value.type);

  return (
    <SidePanel
      open={open}
      onClose={onClose}
      title={field ? t('editFieldTitle') : t('createFieldTitle')}
      closeLabel={tSettings('cancel')}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(value);
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="field-name" className="text-[12px] font-semibold text-muted">
            {t('fieldName')}
          </label>
          <input
            id="field-name"
            required
            disabled={isSystemField}
            value={value.name}
            onChange={(event) => setValue((current) => ({ ...current, name: event.target.value }))}
            className="w-full rounded-md border border-border bg-field px-3 py-2 text-ink disabled:opacity-50"
          />
        </div>

        <Select
          id="field-type"
          label={t('fieldType')}
          disabled={isSystemField}
          value={value.type}
          onChange={(next) =>
            setValue((current) => ({ ...current, type: next as PeopleFieldDtoType }))
          }
          options={EDITABLE_FIELD_TYPES.map((type) => ({
            value: type,
            label: t(fieldTypeLabelKey(type)),
          }))}
        />

        <div className="flex flex-col gap-1">
          <label htmlFor="field-description" className="text-[12px] font-semibold text-muted">
            {t('fieldDescription')}
          </label>
          <input
            id="field-description"
            disabled={isSystemField}
            value={value.description}
            onChange={(event) =>
              setValue((current) => ({ ...current, description: event.target.value }))
            }
            className="w-full rounded-md border border-border bg-field px-3 py-2 text-ink disabled:opacity-50"
          />
        </div>

        {showOptions && (
          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold text-muted">{t('fieldOptions')}</span>
            {value.options.map((option, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  value={option}
                  aria-label={`${t('fieldOptions')} ${index + 1}`}
                  onChange={(event) =>
                    setValue((current) => ({
                      ...current,
                      options: current.options.map((item, itemIndex) =>
                        itemIndex === index ? event.target.value : item,
                      ),
                    }))
                  }
                  className="w-full rounded-md border border-border bg-field px-3 py-2 text-ink"
                />
                <button
                  type="button"
                  aria-label={t('removeOption')}
                  onClick={() =>
                    setValue((current) => ({
                      ...current,
                      options: current.options.filter((_, itemIndex) => itemIndex !== index),
                    }))
                  }
                  className="text-muted hover:text-tone-red"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            ))}
            <Button
              icon={Plus}
              className="w-fit"
              onClick={() => setValue((current) => ({ ...current, options: [...current.options, ''] }))}
            >
              {t('addOption')}
            </Button>
          </div>
        )}

        <Checkbox
          label={t('fieldRequired')}
          checked={value.isRequired}
          disabled={isSystemField}
          onCheckedChange={(checked) => setValue((current) => ({ ...current, isRequired: checked }))}
        />

        <div className="flex items-center gap-2">
          <Button type="submit" variant="primary" size="lg" disabled={isSystemField}>
            {tSettings('save')}
          </Button>
          <Button size="lg" onClick={onClose}>
            {tSettings('cancel')}
          </Button>
        </div>
      </form>
    </SidePanel>
  );
}
