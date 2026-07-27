import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/shared/cn';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-card border border-border bg-surface shadow-card', className)} {...props} />;
}

export interface CardHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  iconBox?: ReactNode;
  title: ReactNode;
  action?: ReactNode;
}

export function CardHeader({ iconBox, title, action, className, ...props }: CardHeaderProps) {
  return (
    <div
      className={cn(
        'flex min-h-[50px] items-center justify-between gap-2 rounded-t-card border-b border-border bg-header px-4 py-2',
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-2">
        {iconBox}
        <span className="text-[15px] font-semibold text-ink">{title}</span>
      </div>
      {action}
    </div>
  );
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-4', className)} {...props} />;
}
