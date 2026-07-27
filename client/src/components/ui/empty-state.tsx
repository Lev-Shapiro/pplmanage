import type { LucideIcon } from 'lucide-react';
import { cn } from '@/shared/cn';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 px-4 py-8 text-center', className)}>
      <Icon size={28} aria-hidden="true" className="text-muted" />
      <p className="text-sm font-semibold text-ink">{title}</p>
      {description && <p className="text-[13px] text-muted">{description}</p>}
    </div>
  );
}
