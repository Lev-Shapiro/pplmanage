'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  EMPTY_VALUE,
  FIELD_LABEL_KEYS,
  FILTERABLE_FIELDS,
  NOT_EMPTY_VALUE,
  type DirectoryFilterState,
  type FilterFieldKey,
} from './directory-filters';

export interface DirectoryFilterChipsProps {
  filters: DirectoryFilterState;
  onRemove: (field: FilterFieldKey, value: string) => void;
}

export function DirectoryFilterChips({ filters, onRemove }: DirectoryFilterChipsProps) {
  const t = useTranslations('Directory');

  const chips = FILTERABLE_FIELDS.flatMap((field) =>
    filters[field].map((value) => {
      const valueLabel = value === EMPTY_VALUE ? t('emptyValue') : value === NOT_EMPTY_VALUE ? t('notEmptyValue') : value;
      return { field, value, label: `${t(FIELD_LABEL_KEYS[field])}: ${valueLabel}` };
    }),
  );

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((chip) => (
        <span
          key={`${chip.field}-${chip.value}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-field px-2.5 py-1 text-[12px] text-ink"
        >
          {chip.label}
          <button
            type="button"
            onClick={() => onRemove(chip.field, chip.value)}
            aria-label={t('removeFilter', { label: chip.label })}
            className="text-muted hover:text-ink"
          >
            <X size={12} aria-hidden="true" />
          </button>
        </span>
      ))}
    </div>
  );
}
