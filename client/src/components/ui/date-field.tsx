import type { InputHTMLAttributes } from 'react';
import { cn } from '@/shared/cn';

export interface DateFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'id' | 'type'> {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}

export function DateField({ id, label, value, onChange, hint, className, ...props }: DateFieldProps) {
  return (
    <div className="flex w-full flex-col gap-1">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-[12px] font-semibold text-muted">
          {label}
        </label>
        {hint && <span className="text-[11px] text-muted">{hint}</span>}
      </div>
      <input
        id={id}
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn('w-full rounded-md border border-border bg-field px-3 py-2 text-ink', className)}
        {...props}
      />
    </div>
  );
}
