'use client';

import { forwardRef, type ButtonHTMLAttributes } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/shared/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'link';
type ButtonSize = 'sm' | 'md' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-ink font-semibold',
  secondary: 'bg-border-strong text-[12px] font-semibold text-ink hover:bg-[#dae0e7]',
  ghost: 'bg-transparent text-ink hover:bg-canvas',
  link: 'bg-transparent text-link',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-2 py-1.5 text-[12px]',
  md: 'px-2 py-1.5 text-[12px]',
  icon: 'h-7 w-7 p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon: Icon, type, className, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-[4px] leading-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link disabled:pointer-events-none disabled:opacity-50',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {Icon && <Icon size={16} aria-hidden="true" />}
      {children}
    </button>
  );
});
