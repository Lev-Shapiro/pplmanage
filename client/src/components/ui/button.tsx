'use client';

import { forwardRef, type ButtonHTMLAttributes } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/shared/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'link';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';
type ButtonRadius = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  radius?: ButtonRadius;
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
  lg: 'px-3 py-3 text-[14px]',
  icon: 'h-7 w-7 p-0',
};

const radiusClasses: Record<ButtonRadius, string> = {
  sm: 'rounded-[4px]',
  md: 'rounded-[6px]',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', radius = 'sm', icon: Icon, type, className, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 leading-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link disabled:pointer-events-none disabled:opacity-50',
        radiusClasses[radius],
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
