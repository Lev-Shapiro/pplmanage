'use client';

import { useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import type { LeaveBalanceDto } from '@/api/model';
import { Dialog } from '@/components/ui/dialog';
import { cn } from '@/shared/cn';

type AccrualPeriod = 'current' | 'next';

export interface LeaveForecastPanelProps {
  balance: LeaveBalanceDto;
  open: boolean;
  onClose: () => void;
}

function periodRange(period: AccrualPeriod) {
  const now = new Date();
  const year = now.getFullYear() + (period === 'next' ? 1 : 0);
  const start = period === 'next' ? new Date(year, 0, 1, 12) : now;
  return { start, end: new Date(year, 11, 31, 12) };
}

export function LeaveForecastPanel({ balance, open, onClose }: LeaveForecastPanelProps) {
  const t = useTranslations('Home');
  const format = useFormatter();
  const [period, setPeriod] = useState<AccrualPeriod>('current');

  const { start, end } = periodRange(period);
  const dateOptions = { day: 'numeric', month: 'short', year: 'numeric' } as const;
  const range = `${format.dateTime(start, dateOptions)} - ${format.dateTime(end, dateOptions)}`;
  const available = period === 'current' ? balance.availableDays : 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('forecastTitle', { type: balance.leaveType.name })}
      closeLabel={t('closeDialog')}
      className="max-w-[560px]"
    >
      <div className="-m-4">
        <div className="flex gap-1 px-4 pt-4">
          {(['current', 'next'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setPeriod(value)}
              className={cn(
                'rounded-[4px] px-3 py-1.5 text-[12px] font-semibold transition-colors',
                period === value ? 'bg-canvas text-ink' : 'text-muted hover:bg-canvas',
              )}
            >
              {value === 'current' ? t('forecastPeriodCurrent') : t('forecastPeriodNext')}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between px-4 py-4">
          <h3 className="m-0 text-base font-bold text-ink">
            {t('forecastHeading')} <span className="font-normal text-muted">({range})</span>
          </h3>
          <span className="font-semibold text-ink">{t('daysValue', { value: available })}</span>
        </div>

        <div className="flex border-y border-border p-3 text-center text-[12px]">
          <div className="flex-1 border-r border-border">
            <div className="text-muted">{t('forecastAvailableBalance')}</div>
            <div className="font-semibold text-ink">{t('daysValue', { value: available })}</div>
          </div>
          <div className="flex-1">
            <div className="text-muted">{t('forecastAccrued')}</div>
            <div className="font-semibold text-ink">&ndash;</div>
          </div>
        </div>

        <div className="p-4">
          <div className="mb-2 text-[12px] text-muted">{t('forecastRowCount', { shown: 1, total: 1 })}</div>
          <div className="overflow-hidden rounded-md border border-border shadow-card">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-header">
                <tr>
                  <th className="px-3 py-2 font-semibold text-ink">{t('forecastColumnUpdate')}</th>
                  <th className="px-3 py-2 font-semibold text-ink">{t('forecastColumnDescription')}</th>
                  <th className="px-3 py-2 text-right font-semibold text-ink">{t('forecastColumnAccrued')}</th>
                  <th className="px-3 py-2 text-right font-semibold text-ink">{t('forecastColumnBalance')}</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-border">
                  <td className="px-3 py-2 text-ink">{format.dateTime(start, dateOptions)}</td>
                  <td className="px-3 py-2 text-ink">{t('forecastAvailableBalance')}</td>
                  <td className="px-3 py-2 text-right text-ink">&ndash;</td>
                  <td className="px-3 py-2 text-right text-ink">{t('daysValue', { value: available })}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
