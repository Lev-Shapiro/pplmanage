import { createElement } from 'react';
import type { CalendarLeaveBarDto } from '@/api/model';
import { getLeaveTypeIcon, getLeaveTypeToneVariable } from '@/shared/leave-type-visuals';

export interface TimelineLeaveBarProps {
  bar: CalendarLeaveBarDto;
}

export function TimelineLeaveBar({ bar }: TimelineLeaveBarProps) {
  const tone = getLeaveTypeToneVariable(bar.leaveType.color);
  const isApproved = bar.status === 'APPROVED';

  return (
    <div
      className="absolute left-0.5 top-[13px] z-[2] flex items-center gap-1 overflow-hidden rounded-sm px-1"
      style={{
        width: `calc(${bar.span} * 100% - 5px)`,
        backgroundColor: isApproved ? `color-mix(in srgb, ${tone} 19%, transparent)` : 'var(--color-surface)',
        border: `1px solid ${isApproved ? `color-mix(in srgb, ${tone} 19%, transparent)` : tone}`,
      }}
      title={`${bar.leaveType.name} - ${isApproved ? 'Approved' : 'Pending'}`}
      data-testid="calendar-leave-bar"
    >
      {createElement(getLeaveTypeIcon(bar.leaveType.icon), {
        size: 12,
        style: { color: tone, opacity: isApproved ? 1 : 0.4 },
      })}
      {bar.span > 1 ? (
        <span className="truncate text-xs font-medium" style={{ color: tone }}>
          {bar.leaveType.name}
        </span>
      ) : null}
    </div>
  );
}
