'use client';

import { useState } from 'react';
import { CalendarClock, ChevronLeft, ChevronRight, Plane } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { LeaveTypeDtoDisplay } from '@/api/model';
import { useTimeOffControllerBalances } from '@/api/time-off/time-off';
import { useRequestTimeOff } from '@/components/time-off/request-time-off-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { IconBox } from '@/components/ui/icon-box';
import { getLeaveTypeIcon, getLeaveTypeTone } from '@/shared/leave-type-visuals';
import { LeaveForecastPanel } from './leave-forecast-panel';

export function LeaveBalanceCarousel() {
  const t = useTranslations('Home');
  const { openRequestTimeOff } = useRequestTimeOff();
  const balancesQuery = useTimeOffControllerBalances();
  const balances = balancesQuery.data?.data ?? [];
  const [index, setIndex] = useState(0);
  const [isForecastOpen, setIsForecastOpen] = useState(false);

  const total = balances.length;
  const current = index < total ? balances[index] : undefined;
  const isUsed = current?.leaveType.display === LeaveTypeDtoDisplay.USED;
  const value = current ? (isUsed ? current.usedDays : current.availableDays) : null;
  const valueLabel = isUsed ? t('usedLabel') : t('daysAvailable');

  function goToPrevious() {
    setIndex((previousIndex) => (previousIndex - 1 + total) % total);
  }

  function goToNext() {
    setIndex((previousIndex) => (previousIndex + 1) % total);
  }

  return (
    <Card data-testid="leave-balance-carousel">
      <CardHeader
        iconBox={
          <IconBox
            icon={current ? getLeaveTypeIcon(current.leaveType.icon) : Plane}
            tone={current ? getLeaveTypeTone(current.leaveType.color) : 'yellow'}
          />
        }
        title={
          current ? (
            <span className="flex items-baseline gap-2">
              <span>{current.leaveType.name}</span>
              <span className="text-[12px] font-normal text-muted">
                {t('slidePosition', { current: index + 1, total })}
              </span>
            </span>
          ) : (
            t('leaveBalanceTitle')
          )
        }
        action={
          total > 1 && (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                icon={ChevronLeft}
                aria-label={t('previousSlide')}
                onClick={goToPrevious}
                className="h-6 w-6 rounded-full border border-border"
              />
              <Button
                variant="ghost"
                size="icon"
                icon={ChevronRight}
                aria-label={t('nextSlide')}
                onClick={goToNext}
                className="h-6 w-6 rounded-full border border-border"
              />
            </div>
          )
        }
      />
      <CardBody className="flex flex-col gap-4">
        {current && (
          <div className="flex flex-col gap-1">
            <span className="text-lg font-semibold text-primary">{value}</span>
            <span className="text-[12px] text-muted">{valueLabel}</span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={openRequestTimeOff} className="flex-1">
            {t('requestTimeOff')}
          </Button>
          <Button
            variant="secondary"
            size="icon"
            icon={CalendarClock}
            aria-label={t('forecastBalanceDetails')}
            onClick={() => setIsForecastOpen(true)}
          />
        </div>
      </CardBody>
      {current && (
        <LeaveForecastPanel balance={current} open={isForecastOpen} onClose={() => setIsForecastOpen(false)} />
      )}
    </Card>
  );
}
