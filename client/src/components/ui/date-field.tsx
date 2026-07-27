import type { InputHTMLAttributes } from 'react';
import { cn } from '@/shared/cn';

export interface DateFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'id' | 'type'> {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function DateField({ id, label, value, onChange, className, ...props }: DateFieldProps) {
  return (
    <div className="flex w-full flex-col gap-1">
      <label htmlFor={id} className="text-[12px] font-semibold text-muted">
        {label}
      </label>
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
