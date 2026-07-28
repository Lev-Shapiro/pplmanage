import { Briefcase, Cake, CalendarDays, Sparkles, type LucideIcon } from 'lucide-react';
import type { CalendarEventCountsDto } from '@/api/model';

export interface MonthDayChipsProps {
  counts: CalendarEventCountsDto;
}

const CHIP_CONFIG: { key: keyof CalendarEventCountsDto; icon: LucideIcon }[] = [
  { key: 'birthdays', icon: Cake },
  { key: 'anniversaries', icon: Briefcase },
  { key: 'holidays', icon: CalendarDays },
  { key: 'events', icon: Sparkles },
];

export function MonthDayChips({ counts }: MonthDayChipsProps) {
  return (
    <div className="flex flex-wrap gap-1">
      {CHIP_CONFIG.filter(({ key }) => counts[key] > 0).map(({ key, icon: Icon }) => (
        <span key={key} className="inline-flex items-center gap-1 rounded bg-field p-1">
          <span className="text-xs font-medium text-ink">{counts[key]}</span>
          <Icon size={12} className="text-primary" aria-hidden="true" />
        </span>
      ))}
    </div>
  );
}
