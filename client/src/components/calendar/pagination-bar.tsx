'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/shared/cn';

export interface PaginationBarProps {
  total: number;
  page: number;
  perPage: number;
  onPageChange: (page: number) => void;
}

export function PaginationBar({ total, page, perPage, onPageChange }: PaginationBarProps) {
  const t = useTranslations('Calendar');
  const pageCount = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : Math.min((page - 1) * perPage + 1, total);
  const to = Math.min(page * perPage, total);
  const isFirstPage = page <= 1;
  const isLastPage = page >= pageCount;

  return (
    <div className="flex items-center justify-between">
      <p className="text-xs text-muted">{t('displaying', { from, to, total })}</p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label={t('previousPage')}
          disabled={isFirstPage}
          onClick={() => onPageChange(page - 1)}
          className="text-border disabled:pointer-events-none disabled:opacity-50"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            onClick={() => onPageChange(pageNumber)}
            className={cn('min-w-6 px-1 text-xs', pageNumber === page ? 'font-bold text-ink' : 'text-muted')}
          >
            {pageNumber}
          </button>
        ))}
        <button
          type="button"
          aria-label={t('nextPage')}
          disabled={isLastPage}
          onClick={() => onPageChange(page + 1)}
          className="text-border disabled:pointer-events-none disabled:opacity-50"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
