import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/shared/cn';

export interface SettingsPageHeaderProps {
  backHref: string;
  backLabel: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function SettingsPageHeader({
  backHref,
  backLabel,
  title,
  subtitle,
  actions,
  children,
  className,
}: SettingsPageHeaderProps) {
  return (
    <div className={cn('flex flex-col gap-3 border-b border-border bg-canvas px-6 pt-4', className)}>
      <Link
        href={backHref}
        prefetch={false}
        className="flex w-fit items-center gap-1 text-sm text-muted hover:text-ink"
      >
        <ChevronLeft size={16} aria-hidden="true" />
        {backLabel}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-2xl font-semibold text-ink">{title}</h1>
          {subtitle && <p className="text-[13px] text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {children}
    </div>
  );
}
