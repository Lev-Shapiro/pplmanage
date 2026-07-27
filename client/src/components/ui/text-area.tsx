import type { TextareaHTMLAttributes } from 'react';
import { cn } from '@/shared/cn';

export interface TextAreaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange' | 'id'> {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}

export function TextArea({ id, label, value, onChange, rows = 4, className, ...props }: TextAreaProps) {
  return (
    <div className="flex w-full flex-col gap-1">
      <label htmlFor={id} className="text-[12px] font-semibold text-muted">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn('w-full rounded-md border border-border bg-field px-3 py-2 text-ink', className)}
        {...props}
      />
    </div>
  );
}
