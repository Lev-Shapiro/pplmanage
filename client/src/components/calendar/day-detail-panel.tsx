'use client';

import { CalendarX, Star } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCalendarControllerDay } from '@/api/calendar/calendar';
import type { CalendarAnniversaryDto, CalendarDayDetailDto, CalendarDayEntryDto } from '@/api/model';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { SidePanel } from '@/components/ui/side-panel';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/shared/cn';

export interface DayDetailPanelProps {
  date: string | null;
  onClose: () => void;
}

function formatLongDate(date: string, locale: string): string {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(
    parsed,
  );
}

interface SectionHeadingProps {
  title: string;
  count: number;
}

function SectionHeading({ title, count }: SectionHeadingProps) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <Badge tone="slate">{count}</Badge>
    </div>
  );
}

interface HolidayEventRowProps {
  entry: CalendarDayEntryDto;
  allDayLabel: string;
}

function HolidayEventRow({ entry, allDayLabel }: HolidayEventRowProps) {
  const isEvent = entry.kind === 'EVENT';

  return (
    <div className={cn('rounded-md p-2', isEvent ? 'bg-event' : 'bg-holiday')}>
      <div className="flex items-center gap-1.5">
        <Star size={12} className="fill-holiday-icon text-holiday-icon" aria-hidden="true" />
        <span className="text-sm font-medium text-ink">{entry.title}</span>
      </div>
      <div className="flex items-center justify-between text-xs text-muted">
        <span>{entry.country ?? ''}</span>
        <span>{allDayLabel}</span>
      </div>
    </div>
  );
}

interface AnniversaryRowProps {
  anniversary: CalendarAnniversaryDto;
  yearsLabel: string;
}

function AnniversaryRow({ anniversary, yearsLabel }: AnniversaryRowProps) {
  const { employee } = anniversary;

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <Avatar name={employee.fullName} src={employee.avatarUrl} size={32} />
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{employee.fullName}</p>
          <p className="truncate text-xs text-muted">{employee.jobTitle}</p>
        </div>
      </div>
      <span className="shrink-0 text-xs font-medium text-ink">{yearsLabel}</span>
    </div>
  );
}

interface DayDetailBodyProps {
  detail: CalendarDayDetailDto;
}

function DayDetailBody({ detail }: DayDetailBodyProps) {
  const t = useTranslations('Calendar');

  if (
    detail.holidaysAndEvents.length === 0 &&
    detail.birthdays.length === 0 &&
    detail.anniversaries.length === 0
  ) {
    return <EmptyState icon={CalendarX} title={t('dayEmpty')} className="p-4" />;
  }

  return (
    <>
      {detail.holidaysAndEvents.length > 0 && (
        <section className="border-b p-4">
          <SectionHeading title={t('sectionHolidaysEvents')} count={detail.holidaysAndEvents.length} />
          <div className="flex flex-col gap-2">
            {detail.holidaysAndEvents.map((entry, index) => (
              <HolidayEventRow key={index} entry={entry} allDayLabel={t('allDay')} />
            ))}
          </div>
        </section>
      )}
      {detail.birthdays.length > 0 && (
        <section className="border-b p-4">
          <SectionHeading title={t('sectionBirthdays')} count={detail.birthdays.length} />
          <div className="flex flex-col gap-2">
            {detail.birthdays.map((employee) => (
              <div key={employee.id} className="flex items-center gap-2">
                <Avatar name={employee.fullName} src={employee.avatarUrl} size={32} />
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{employee.fullName}</p>
                  <p className="truncate text-xs text-muted">{employee.jobTitle}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      {detail.anniversaries.length > 0 && (
        <section className="border-b p-4">
          <SectionHeading title={t('sectionAnniversaries')} count={detail.anniversaries.length} />
          <div className="flex flex-col gap-2">
            {detail.anniversaries.map((anniversary) => (
              <AnniversaryRow
                key={anniversary.employee.id}
                anniversary={anniversary}
                yearsLabel={t('years', { count: anniversary.years })}
              />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function DayDetailLoading() {
  return (
    <div className="flex flex-col gap-3 p-4">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}

export function DayDetailPanel({ date, onClose }: DayDetailPanelProps) {
  const t = useTranslations('Calendar');
  const locale = useLocale();
  const dayQuery = useCalendarControllerDay({ date: date ?? '' }, { query: { enabled: date !== null } });
  const detail = dayQuery.data?.data;

  return (
    <SidePanel
      open={date !== null}
      onClose={onClose}
      title={date ? formatLongDate(date, locale) : ''}
      closeLabel={t('closeDialog')}
    >
      <div data-testid="calendar-day-panel" className="-m-4">
        {detail ? <DayDetailBody detail={detail} /> : <DayDetailLoading />}
      </div>
    </SidePanel>
  );
}
