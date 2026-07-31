'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, GripVertical, MoreHorizontal, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PeopleFieldDto, PeopleFieldGroupDto } from '@/api/model';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Popover } from '@/components/ui/popover';
import { FieldRow } from './field-row';
import { useFieldReorder } from './use-field-reorder';

export interface FieldGroupCardProps {
  group: PeopleFieldGroupDto;
  onToggleField: (field: PeopleFieldDto, isEnabled: boolean) => void;
  onEditField: (field: PeopleFieldDto) => void;
  onDeleteField: (field: PeopleFieldDto) => void;
  onReorderField: (fieldId: string, order: number) => void;
  onAddField: () => void;
  onDeleteGroup: () => void;
}

export function FieldGroupCard({
  group,
  onToggleField,
  onEditField,
  onDeleteField,
  onReorderField,
  onAddField,
  onDeleteGroup,
}: FieldGroupCardProps) {
  const t = useTranslations('Settings.peopleData');
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { items, draggingId, handleDragStart, handleDragOver, handleDrop } = useFieldReorder(
    group.fields,
    onReorderField,
  );

  return (
    <Card>
      <div className="flex items-center gap-2 px-4 py-3">
        <GripVertical size={14} aria-hidden="true" className="shrink-0 cursor-grab text-muted" />

        <button
          type="button"
          onClick={() => setIsExpanded((value) => !value)}
          aria-expanded={isExpanded}
          className="flex-1 text-left text-[15px] font-semibold text-ink"
        >
          {group.name}
        </button>

        <button
          type="button"
          aria-label={isExpanded ? t('collapseGroup') : t('expandGroup')}
          onClick={() => setIsExpanded((value) => !value)}
          className="text-muted hover:text-ink"
        >
          {isExpanded ? (
            <ChevronUp size={16} aria-hidden="true" />
          ) : (
            <ChevronDown size={16} aria-hidden="true" />
          )}
        </button>

        {!group.isSystem && (
          <Popover
            open={isMenuOpen}
            onOpenChange={setIsMenuOpen}
            trigger={
              <Button
                variant="ghost"
                size="icon"
                icon={MoreHorizontal}
                aria-label={t('groupMenu')}
                onClick={() => setIsMenuOpen((value) => !value)}
              />
            }
          >
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                onDeleteGroup();
              }}
              className="block w-full px-3 py-2 text-left text-sm text-ink hover:bg-canvas"
            >
              {t('deleteGroup')}
            </button>
          </Popover>
        )}
      </div>

      {isExpanded && (
        <div className="border-t border-border px-4 py-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-ink">{t('fields')}</span>
            <Button icon={Plus} onClick={onAddField}>
              {t('addField')}
            </Button>
          </div>

          <div className="rounded-[6px] border border-border">
            {items.map((field) => (
              <FieldRow
                key={field.id}
                field={field}
                isDragging={draggingId === field.id}
                onToggle={(isEnabled) => onToggleField(field, isEnabled)}
                onEdit={() => onEditField(field)}
                onDelete={() => onDeleteField(field)}
                onDragStart={handleDragStart(field.id)}
                onDragOver={handleDragOver(field.id)}
                onDrop={handleDrop}
              />
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
