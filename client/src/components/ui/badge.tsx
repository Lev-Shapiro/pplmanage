import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/shared/cn';

type BadgeTone = 'blue' | 'slate' | 'yellow' | 'orange';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  tone?: BadgeTone;
}

const toneClasses: Record<BadgeTone, string> = {
  blue: 'bg-tone-blue/15 text-tone-blue',
  slate: 'bg-tone-slate/15 text-tone-slate',
  yellow: 'bg-primary/20 text-ink',
  orange: 'bg-tone-orange/15 text-tone-orange',
};

export function Badge({ children, tone = 'slate', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[12px] font-semibold',
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
