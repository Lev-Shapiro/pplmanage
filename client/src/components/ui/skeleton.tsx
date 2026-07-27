import type { HTMLAttributes } from 'react';
import { cn } from '@/shared/cn';

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('animate-pulse rounded bg-border-strong', className)} {...props} />;
}
