'use client';

import type { InputHTMLAttributes, ReactNode, RefObject } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/shared/cn';

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'id'> {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  kbdHint?: string;
  children?: ReactNode;
  inputRef?: RefObject<HTMLInputElement | null>;
}

export function SearchInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  kbdHint,
  children,
  inputRef,
  className,
  ...props
}: SearchInputProps) {
  return (
    <div className={cn('relative', className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="flex items-center gap-2 rounded-md bg-field px-3 py-2">
        <Search size={16} aria-hidden="true" className="shrink-0 text-muted" />
        <input
          id={id}
          ref={inputRef}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
          {...props}
        />
        {kbdHint && (
          <kbd className="shrink-0 rounded-[4px] bg-border-strong px-1.5 py-0.5 text-[11px] text-muted">
            {kbdHint}
          </kbd>
        )}
      </div>
      {children}
    </div>
  );
}
