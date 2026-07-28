'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useCalendarControllerMy } from '@/api/calendar/calendar';
import { CalendarMonthNav } from '@/components/calendar/calendar-month-nav';
import { CalendarPageHeader } from '@/components/calendar/calendar-page-header';
import { DayDetailPanel } from '@/components/calendar/day-detail-panel';
import { MonthGrid } from '@/components/calendar/month-grid';
import { ShareCalendarDialog } from '@/components/calendar/share-calendar-dialog';
import { Button } from '@/components/ui/button';
import { useCalendarQueryState } from '@/shared/calendar-state';

function CalendarMyPageContent() {
  const { month, setMonth, resetMonth } = useCalendarQueryState();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const myQuery = useCalendarControllerMy({ month });
  const days = myQuery.data?.data.days ?? [];

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <CalendarMonthNav variant="buttons" month={month} onChange={setMonth} onReset={resetMonth} />
      <MonthGrid days={days} onSelectDay={setSelectedDate} />
      <DayDetailPanel date={selectedDate} onClose={() => setSelectedDate(null)} />
    </div>
  );
}

export default function CalendarMyPage() {
  const t = useTranslations('Calendar');
  const [shareOpen, setShareOpen] = useState(false);

  return (
    <div className="flex flex-1 flex-col">
      <CalendarPageHeader
        scope="my"
        action={
          <Button variant="secondary" onClick={() => setShareOpen(true)}>
            {t('share')}
          </Button>
        }
      />
      <CalendarMyPageContent />
      <ShareCalendarDialog open={shareOpen} onClose={() => setShareOpen(false)} />
    </div>
  );
}
