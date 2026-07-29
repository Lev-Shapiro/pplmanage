import Image from 'next/image';
import { cn } from '@/shared/cn';

type AvatarSize = 24 | 28 | 32 | 40 | 48 | 56 | 64;

export interface AvatarProps {
  name: string;
  src?: string | null;
  size?: AvatarSize;
  className?: string;
}

const sizeClasses: Record<AvatarSize, string> = {
  24: 'h-6 w-6 text-[10px]',
  28: 'h-7 w-7 text-[11px]',
  32: 'h-8 w-8 text-[12px]',
  40: 'h-10 w-10 text-sm',
  48: 'h-12 w-12 text-base',
  56: 'h-14 w-14 text-lg',
  64: 'h-16 w-16 text-xl',
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function Avatar({ name, src, size = 32, className }: AvatarProps) {
  if (src) {
    return (
      <Image
        src={src}
        alt={name}
        width={size}
        height={size}
        unoptimized
        className={cn('rounded-full object-cover', sizeClasses[size], className)}
      />
    );
  }

  const hasName = name.trim().length > 0;

  return (
    <span
      role={hasName ? 'img' : undefined}
      aria-label={hasName ? name : undefined}
      aria-hidden={hasName ? undefined : true}
      className={cn(
        'inline-flex items-center justify-center rounded-full bg-muted/20 font-semibold text-muted',
        sizeClasses[size],
        className,
      )}
    >
      <span aria-hidden="true">{getInitials(name)}</span>
    </span>
  );
}
