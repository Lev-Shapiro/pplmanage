import { Star } from 'lucide-react';
import type { CalendarHolidayMarkerDto } from '@/api/model';

export interface TimelineHolidayMarkerProps {
  holiday: CalendarHolidayMarkerDto;
}

export function TimelineHolidayMarker({ holiday }: TimelineHolidayMarkerProps) {
  return (
    <div
      className="absolute inset-0.5 z-[1] flex items-start rounded-md bg-holiday px-1"
      title={holiday.name}
      data-testid="calendar-holiday"
    >
      <Star size={10} className="fill-holiday-icon text-holiday-icon" />
    </div>
  );
}
