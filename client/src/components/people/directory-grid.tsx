'use client';

import { Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { DirectoryItemDto } from '@/api/model';
import { Link } from '@/i18n/navigation';
import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';

export interface DirectoryGridProps {
  items: DirectoryItemDto[];
}

export function DirectoryGrid({ items }: DirectoryGridProps) {
  const t = useTranslations('Directory');

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <Card key={item.id} className="flex flex-col items-center gap-2 p-4 text-center">
          <Link href={`/people/${item.id}`} className="flex flex-col items-center gap-2">
            <Avatar name={item.fullName} src={item.avatarUrl} size={64} />
            <span className="font-semibold text-ink hover:text-link">{item.fullName}</span>
            <span className="text-[13px] text-muted">
              {t('positionInLocation', { position: item.position ?? '—', location: item.location ?? '—' })}
            </span>
          </Link>
          {item.email ? (
            <a
              href={`mailto:${item.email}`}
              aria-label={t('emailButtonLabel', { name: item.fullName })}
              className="mt-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-field text-muted hover:text-ink"
            >
              <Mail size={16} aria-hidden="true" />
            </a>
          ) : (
            <span className="mt-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-field text-muted opacity-50">
              <Mail size={16} aria-hidden="true" />
            </span>
          )}
        </Card>
      ))}
    </div>
  );
}
