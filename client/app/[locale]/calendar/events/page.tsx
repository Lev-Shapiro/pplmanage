'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useCalendarControllerEvents } from '@/api/calendar/calendar';
import type { CalendarControllerEventsParams } from '@/api/model';
import { CalendarMonthNav } from '@/components/calendar/calendar-month-nav';
import { CalendarPageHeader } from '@/components/calendar/calendar-page-header';
import { DayDetailPanel } from '@/components/calendar/day-detail-panel';
import { EventsFilterDrawer } from '@/components/calendar/events-filter-drawer';
import { MonthGrid } from '@/components/calendar/month-grid';
import { ShareCalendarDialog } from '@/components/calendar/share-calendar-dialog';
import { Button } from '@/components/ui/button';
import { useCalendarQueryState } from '@/shared/calendar-state';

interface CalendarEventsPageContentProps {
  shareOpen: boolean;
  onShareClose: () => void;
}

function CalendarEventsPageContent({ shareOpen, onShareClose }: CalendarEventsPageContentProps) {
  const { month, setMonth, resetMonth, filters, toggleFilter, eventType, setEventType } = useCalendarQueryState();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const params: CalendarControllerEventsParams = {
    month,
    type: eventType || undefined,
    teamIds: filters.teamIds,
    positionIds: filters.positionIds,
    departmentIds: filters.departmentIds,
    divisionIds: filters.divisionIds,
    locationIds: filters.locationIds,
  };

  const eventsQuery = useCalendarControllerEvents(params);
  const days = eventsQuery.data?.data.days ?? [];

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <CalendarMonthNav variant="buttons" month={month} onChange={setMonth} onReset={resetMonth} />
        <EventsFilterDrawer
          eventType={eventType}
          onEventTypeChange={setEventType}
          filters={filters}
          onToggleFilter={toggleFilter}
        />
      </div>
      <MonthGrid days={days} onSelectDay={setSelectedDate} />
      <DayDetailPanel date={selectedDate} onClose={() => setSelectedDate(null)} />
      <ShareCalendarDialog open={shareOpen} onClose={onShareClose} eventType={eventType} />
    </div>
  );
}

export default function CalendarEventsPage() {
  const t = useTranslations('Calendar');
  const [shareOpen, setShareOpen] = useState(false);

  return (
    <div className="flex flex-1 flex-col">
      <CalendarPageHeader
        scope="company"
        tab="calendar"
        action={
          <Button variant="secondary" onClick={() => setShareOpen(true)}>
            {t('share')}
          </Button>
        }
      />
      <CalendarEventsPageContent shareOpen={shareOpen} onShareClose={() => setShareOpen(false)} />
    </div>
  );
}
