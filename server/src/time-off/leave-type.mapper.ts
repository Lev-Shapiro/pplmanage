import { LeaveTypeDto } from './dto/leave-type.dto';

interface LeaveTypeRow {
  id: string;
  slug: string;
  name: string;
  icon: string;
  color: string;
  display: 'AVAILABLE' | 'USED';
}

export function toLeaveTypeDto(leaveType: LeaveTypeRow): LeaveTypeDto {
  return {
    id: leaveType.id,
    slug: leaveType.slug,
    name: leaveType.name,
    icon: leaveType.icon,
    color: leaveType.color,
    display: leaveType.display,
  };
}
