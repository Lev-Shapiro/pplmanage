import { CalendarClock, Cross, Plane, Sun, type LucideIcon } from 'lucide-react';
import type { IconBoxTone } from '@/components/ui/icon-box';

const ICONS_BY_SLUG: Record<string, LucideIcon> = {
  plane: Plane,
  sun: Sun,
  cross: Cross,
  'user-clock': CalendarClock,
};

const TONES_BY_COLOR: Record<string, IconBoxTone> = {
  yellow: 'yellow',
  teal: 'teal',
  orange: 'orange',
  red: 'red',
  blue: 'blue',
  slate: 'slate',
};

export function getLeaveTypeIcon(icon: string): LucideIcon {
  return ICONS_BY_SLUG[icon] ?? Plane;
}

export function getLeaveTypeTone(color: string): IconBoxTone {
  return TONES_BY_COLOR[color] ?? 'slate';
}
