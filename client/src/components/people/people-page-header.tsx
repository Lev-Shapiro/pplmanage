import type { ReactNode } from 'react';
import { cn } from '@/shared/cn';

export interface PeoplePageHeaderProps {
  title: string;
  children?: ReactNode;
  className?: string;
}

export function PeoplePageHeader({ title, children, className }: PeoplePageHeaderProps) {
  return (
    <div className={cn('sticky top-0 z-10 flex flex-col gap-3 bg-canvas pb-4 lg:top-[51px]', className)}>
      <h1 className="text-2xl font-semibold text-ink">{title}</h1>
      {children}
    </div>
  );
}
