'use client';

import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { cn } from '@/shared/cn';

export type CalendarMonthNavVariant = 'stepper' | 'buttons';

export interface CalendarMonthNavProps {
  month: string;
  onChange: (month: string) => void;
  onReset?: () => void;
  variant?: CalendarMonthNavVariant;
}

function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(month: string, locale: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1, 1));
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
}

export function CalendarMonthNav({ month, onChange, onReset, variant = 'stepper' }: CalendarMonthNavProps) {
  const t = useTranslations('Calendar');
  const locale = useLocale();
  const label = formatMonthLabel(month, locale);

  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          'flex items-center',
          variant === 'stepper' && 'divide-x divide-border rounded-[4px] border border-border',
        )}
      >
        <Button
          variant="ghost"
          size="icon"
          icon={ChevronLeft}
          aria-label={t('previousMonth')}
          onClick={() => onChange(shiftMonth(month, -1))}
          className={cn(variant === 'stepper' && 'rounded-none')}
        />
        <span
          data-testid="calendar-month-label"
          className="min-w-[110px] px-2 text-center text-sm font-medium text-ink"
        >
          {label}
        </span>
        <Button
          variant="ghost"
          size="icon"
          icon={ChevronRight}
          aria-label={t('nextMonth')}
          onClick={() => onChange(shiftMonth(month, 1))}
          className={cn(variant === 'stepper' && 'rounded-none')}
        />
      </div>
      {onReset && (
        <Button variant="secondary" size="icon" icon={RotateCcw} aria-label={t('resetMonth')} onClick={onReset} />
      )}
    </div>
  );
}
