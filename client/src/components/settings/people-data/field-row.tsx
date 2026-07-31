'use client';

import type { DragEvent } from 'react';
import { GripVertical, Info, Pencil, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PeopleFieldDto } from '@/api/model';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/shared/cn';
import { fieldTypeLabelKey } from './field-type-labels';

export interface FieldRowProps {
  field: PeopleFieldDto;
  onToggle: (isEnabled: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
  onDragStart: (event: DragEvent<HTMLElement>) => void;
  onDragOver: (event: DragEvent<HTMLElement>) => void;
  onDrop: (event: DragEvent<HTMLElement>) => void;
  isDragging: boolean;
}

export function FieldRow({
  field,
  onToggle,
  onEdit,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
}: FieldRowProps) {
  const t = useTranslations('Settings.peopleData');

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={cn(
        'flex items-center gap-3 border-b border-border px-3 py-2 last:border-b-0',
        isDragging && 'opacity-50',
      )}
    >
      <GripVertical size={14} aria-hidden="true" className="shrink-0 cursor-grab text-muted" />

      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold text-ink">
          {field.name}
          {field.isRequired && (
            <span className="ml-1 text-tone-red">
              *<span className="sr-only">{t('fieldRequired')}</span>
            </span>
          )}
        </span>
        <span className="truncate text-[13px] text-muted">{t(fieldTypeLabelKey(field.type))}</span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {field.description && (
          <span title={field.description} className="text-muted">
            <Info size={14} aria-label={t('fieldInfo')} />
          </span>
        )}
        {!field.isSystem && (
          <button
            type="button"
            aria-label={`${t('deleteField')}: ${field.name}`}
            onClick={onDelete}
            className="text-muted hover:text-tone-red"
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          aria-label={`${t('editField')}: ${field.name}`}
          onClick={onEdit}
          className="text-muted hover:text-ink"
        >
          <Pencil size={14} aria-hidden="true" />
        </button>
        <Switch checked={field.isEnabled} onCheckedChange={onToggle} label={field.name} />
      </div>
    </div>
  );
}
