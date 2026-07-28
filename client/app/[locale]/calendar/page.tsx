'use client';

import { useTranslations } from 'next-intl';
import { useCalendarControllerTimeline } from '@/api/calendar/calendar';
import type { CalendarControllerTimelineParams } from '@/api/model';
import { CalendarPageHeader } from '@/components/calendar/calendar-page-header';
import { PaginationBar } from '@/components/calendar/pagination-bar';
import { TimelineGrid } from '@/components/calendar/timeline-grid';
import { TimelineToolbar } from '@/components/calendar/timeline-toolbar';
import { Button } from '@/components/ui/button';
import { useRequestTimeOff } from '@/components/time-off/request-time-off-dialog';
import { useCalendarQueryState } from '@/shared/calendar-state';
import { useIsHydrated } from '@/shared/use-is-hydrated';

const PAGE_SIZE = 50;

function CalendarTimelinePageContent() {
  const { month, filters, settings, search, page, setPage } = useCalendarQueryState();

  const params: CalendarControllerTimelineParams = {
    month,
    page,
    perPage: PAGE_SIZE,
    q: search,
    employeeIds: filters.employeeIds,
    positionIds: filters.positionIds,
    departmentIds: filters.departmentIds,
    divisionIds: filters.divisionIds,
    locationIds: filters.locationIds,
    teamIds: filters.teamIds,
    leaveTypeIds: filters.leaveTypeIds,
    statuses: filters.statuses,
    showEmptyRows: settings.showEmptyRows,
    showPublicHolidays: settings.showPublicHolidays,
    showLeaveRequests: settings.showLeaveRequests,
  };

  const timelineQuery = useCalendarControllerTimeline(params);
  const timeline = timelineQuery.data?.data;

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <TimelineToolbar />
      <PaginationBar
        total={timeline?.total ?? 0}
        page={timeline?.page ?? page}
        perPage={timeline?.perPage ?? PAGE_SIZE}
        onPageChange={setPage}
      />
      <TimelineGrid days={timeline?.days ?? []} rows={timeline?.rows ?? []} isLoading={timelineQuery.isLoading} />
    </div>
  );
}

export default function CalendarPage() {
  const t = useTranslations('Calendar');
  const isHydrated = useIsHydrated();
  const { openRequestTimeOff } = useRequestTimeOff();

  return (
    <div className="flex flex-1 flex-col">
      <CalendarPageHeader
        scope="company"
        tab="timeline"
        action={
          <Button variant="primary" onClick={openRequestTimeOff} disabled={!isHydrated}>
            {t('requestTimeOff')}
          </Button>
        }
      />
      <CalendarTimelinePageContent />
    </div>
  );
}
