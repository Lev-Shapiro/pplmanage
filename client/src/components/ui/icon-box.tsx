import type { LucideIcon } from 'lucide-react';
import { cn } from '@/shared/cn';

export type IconBoxTone = 'yellow' | 'teal' | 'orange' | 'red' | 'blue' | 'slate';
type IconBoxSize = 24 | 32;

export interface IconBoxProps {
  icon: LucideIcon;
  tone: IconBoxTone;
  size?: IconBoxSize;
  tinted?: boolean;
  className?: string;
}

const toneClasses: Record<IconBoxTone, string> = {
  yellow: 'text-primary',
  teal: 'text-tone-teal',
  orange: 'text-tone-orange',
  red: 'text-tone-red',
  blue: 'text-tone-blue',
  slate: 'text-tone-slate',
};

const tintedClasses: Record<IconBoxTone, string> = {
  yellow: 'bg-primary/15 text-primary',
  teal: 'bg-tone-teal/15 text-tone-teal',
  orange: 'bg-tone-orange/15 text-tone-orange',
  red: 'bg-tone-red/15 text-tone-red',
  blue: 'bg-tone-blue/15 text-tone-blue',
  slate: 'bg-tone-slate/15 text-tone-slate',
};

const sizeClasses: Record<IconBoxSize, string> = {
  24: 'h-6 w-6',
  32: 'h-8 w-8',
};

export function IconBox({ icon: Icon, tone, size = 32, tinted = false, className }: IconBoxProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[4px]',
        sizeClasses[size],
        tinted ? tintedClasses[tone] : cn('bg-icon-box', toneClasses[tone]),
        className,
      )}
    >
      <Icon size={size === 24 ? 14 : 16} aria-hidden="true" />
    </span>
  );
}
