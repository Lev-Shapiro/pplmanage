'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { cn } from '@/shared/cn';

export interface DirectoryPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function DirectoryPagination({ page, totalPages, onPageChange }: DirectoryPaginationProps) {
  const t = useTranslations('Directory');

  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <div className="flex items-center justify-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        icon={ChevronLeft}
        aria-label={t('previousPage')}
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      />
      {pages.map((pageNumber) => (
        <button
          key={pageNumber}
          type="button"
          onClick={() => onPageChange(pageNumber)}
          aria-current={pageNumber === page ? 'page' : undefined}
          className={cn(
            'flex h-7 min-w-7 items-center justify-center rounded-[4px] px-2 text-[12px] font-semibold',
            pageNumber === page ? 'bg-primary text-ink' : 'text-ink hover:bg-canvas',
          )}
        >
          {pageNumber}
        </button>
      ))}
      <Button
        variant="ghost"
        size="icon"
        icon={ChevronRight}
        aria-label={t('nextPage')}
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      />
    </div>
  );
}
