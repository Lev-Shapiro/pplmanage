'use client';

import { useId } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/shared/cn';

export interface CheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  id?: string;
}

export function Checkbox({ checked, onCheckedChange, label, description, disabled, id }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = description ? `${inputId}-description` : undefined;

  return (
    <div className="flex items-start gap-2">
      <div className="relative flex h-4 w-4 shrink-0 items-center justify-center">
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-describedby={descriptionId}
          onChange={(event) => onCheckedChange(event.target.checked)}
          className={cn(
            'peer h-4 w-4 shrink-0 appearance-none rounded-[4px] border border-border bg-surface transition-colors',
            'checked:border-primary checked:bg-primary',
            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link',
            'disabled:cursor-not-allowed disabled:opacity-50',
          )}
        />
        <Check
          size={12}
          strokeWidth={3}
          aria-hidden="true"
          className="pointer-events-none absolute hidden text-ink peer-checked:block"
        />
      </div>
      <div className="flex flex-col gap-0.5">
        <label htmlFor={inputId} className={cn('text-sm text-ink', disabled && 'opacity-50')}>
          {label}
        </label>
        {description && (
          <p id={descriptionId} className="text-[13px] text-muted">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
