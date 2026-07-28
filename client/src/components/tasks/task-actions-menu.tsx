'use client';

import { useState } from 'react';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Popover } from '@/components/ui/popover';

export interface TaskActionsMenuProps {
  onEdit: () => void;
  onDelete: () => void;
}

export function TaskActionsMenu({ onEdit, onDelete }: TaskActionsMenuProps) {
  const t = useTranslations('Tasks');
  const [open, setOpen] = useState(false);

  return (
    <Popover
      align="end"
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button
          variant="ghost"
          radius="md"
          size="icon"
          data-testid="task-detail-overflow-button"
          aria-label={t('overflowMenu')}
          onClick={() => setOpen((current) => !current)}
        >
          <MoreHorizontal size={16} aria-hidden="true" />
        </Button>
      }
    >
      <div className="flex flex-col py-1">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onEdit();
          }}
          className="flex items-center gap-2 px-3 py-2 text-left text-sm text-ink hover:bg-canvas"
        >
          <Pencil size={14} aria-hidden="true" />
          {t('edit')}
        </button>
        <hr className="border-border" />
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onDelete();
          }}
          className="flex items-center gap-2 px-3 py-2 text-left text-sm text-tone-red hover:bg-canvas"
        >
          <Trash2 size={14} aria-hidden="true" />
          {t('delete')}
        </button>
      </div>
    </Popover>
  );
}
