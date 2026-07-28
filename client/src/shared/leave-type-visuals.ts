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

const TONE_VARIABLES: Record<string, string> = {
  yellow: 'var(--tone-yellow)',
  teal: 'var(--tone-teal)',
  orange: 'var(--tone-orange)',
  red: 'var(--tone-red)',
  blue: 'var(--tone-blue)',
  slate: 'var(--tone-slate)',
};

export function getLeaveTypeToneVariable(color: string): string {
  return TONE_VARIABLES[color] ?? TONE_VARIABLES.slate;
}
