'use client';

import { useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/shared/cn';

export interface PasswordFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'id' | 'type'> {
  id: string;
  label: string;
  labelEndSlot?: ReactNode;
  value: string;
  onChange: (value: string) => void;
  showPasswordLabel: string;
  hidePasswordLabel: string;
}

export function PasswordField({
  id,
  label,
  labelEndSlot,
  value,
  onChange,
  showPasswordLabel,
  hidePasswordLabel,
  className,
  ...props
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex w-full flex-col gap-1">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-[12px] font-semibold text-muted">
          {label}
        </label>
        {labelEndSlot}
      </div>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={cn('w-full rounded-md border border-border bg-field px-3 py-2 pr-10 text-ink', className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? hidePasswordLabel : showPasswordLabel}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-muted"
        >
          {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
