'use client';

import { useId } from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '@/shared/cn';

export type AccessValue = 'NONE' | 'VIEW' | 'EDIT';

const ACCESS_OPTIONS: { value: AccessValue; labelKey: string }[] = [
  { value: 'NONE', labelKey: 'accessNone' },
  { value: 'VIEW', labelKey: 'accessView' },
  { value: 'EDIT', labelKey: 'accessEdit' },
];

export interface AccessControlProps {
  value: AccessValue;
  onChange: (value: AccessValue) => void;
  label: string;
  showCustom?: boolean;
  isCustom?: boolean;
}

export function AccessControl({ value, onChange, label, showCustom, isCustom }: AccessControlProps) {
  const t = useTranslations('Settings.roles');
  const groupName = useId();

  return (
    <div className="flex items-center gap-2">
      {showCustom && (
        <span className={cn('text-[13px]', isCustom ? 'text-muted' : 'text-transparent')}>
          {t('accessCustom')}
        </span>
      )}
      <div role="radiogroup" aria-label={label} className="flex items-center gap-1">
        {ACCESS_OPTIONS.map((option) => {
          const isSelected = !isCustom && option.value === value;
          const optionId = `${groupName}-${option.value}`;

          return (
            <div key={option.value} className="contents">
              <input
                id={optionId}
                type="radio"
                name={groupName}
                value={option.value}
                checked={isSelected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <label
                htmlFor={optionId}
                className={cn(
                  'cursor-pointer rounded-[4px] px-2 py-1 text-[13px]',
                  isSelected
                    ? 'bg-surface font-semibold text-ink shadow-card'
                    : 'text-muted hover:text-ink',
                )}
              >
                {t(option.labelKey)}
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}
