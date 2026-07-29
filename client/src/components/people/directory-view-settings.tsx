'use client';

import { useState } from 'react';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, LayoutGrid, List, Settings2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PeopleControllerDirectoryDirection, PeopleControllerDirectorySort } from '@/api/model';
import { Button } from '@/components/ui/button';
import { Popover } from '@/components/ui/popover';
import { Select } from '@/components/ui/select';
import { cn } from '@/shared/cn';
import { SORT_FIELD_LABEL_KEYS, SORT_FIELD_ORDER } from './directory-filters';
import type { DirectoryDisplay } from './use-directory-view-settings';

export interface DirectoryViewSettingsProps {
  display: DirectoryDisplay;
  onDisplayChange: (display: DirectoryDisplay) => void;
  sort: PeopleControllerDirectorySort;
  onSortChange: (sort: PeopleControllerDirectorySort) => void;
  direction: PeopleControllerDirectoryDirection;
  onDirectionToggle: () => void;
}

export function DirectoryViewSettings({
  display,
  onDisplayChange,
  sort,
  onSortChange,
  direction,
  onDirectionToggle,
}: DirectoryViewSettingsProps) {
  const t = useTranslations('Directory');
  const [open, setOpen] = useState(false);

  return (
    <Popover
      align="end"
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="secondary" icon={Settings2} onClick={() => setOpen((value) => !value)}>
          {t('viewSettings')}
        </Button>
      }
    >
      <div className="flex w-64 flex-col gap-4 p-3">
        <div className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-muted">{t('displayLabel')}</span>
          <div className="flex gap-1 rounded-md bg-field p-1">
            <button
              type="button"
              onClick={() => onDisplayChange('list')}
              className={cn(
                'flex flex-1 items-center justify-center gap-1.5 rounded-[4px] px-2 py-1.5 text-[12px] font-semibold',
                display === 'list' ? 'bg-surface text-ink shadow-card' : 'text-muted',
              )}
            >
              <List size={14} aria-hidden="true" />
              {t('displayList')}
            </button>
            <button
              type="button"
              onClick={() => onDisplayChange('grid')}
              className={cn(
                'flex flex-1 items-center justify-center gap-1.5 rounded-[4px] px-2 py-1.5 text-[12px] font-semibold',
                display === 'grid' ? 'bg-surface text-ink shadow-card' : 'text-muted',
              )}
            >
              <LayoutGrid size={14} aria-hidden="true" />
              {t('displayGrid')}
            </button>
          </div>
        </div>

        <div className="flex items-end gap-2">
          <Select
            id="directory-sort-field"
            label={t('sortByLabel')}
            value={sort}
            onChange={(value) => onSortChange(value as PeopleControllerDirectorySort)}
            options={SORT_FIELD_ORDER.map((field) => ({ value: field, label: t(SORT_FIELD_LABEL_KEYS[field]) }))}
            className="flex-1"
          />
          <Button
            variant="secondary"
            size="icon"
            icon={direction === 'asc' ? ArrowUpNarrowWide : ArrowDownWideNarrow}
            aria-label={direction === 'asc' ? t('sortDirectionAscending') : t('sortDirectionDescending')}
            onClick={onDirectionToggle}
          />
        </div>
      </div>
    </Popover>
  );
}
