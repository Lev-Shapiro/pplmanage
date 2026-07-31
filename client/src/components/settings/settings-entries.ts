import {
  Bell,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarOff,
  ClipboardList,
  Clock,
  CreditCard,
  Database,
  Download,
  FileText,
  FileWarning,
  Home,
  KeyRound,
  Link2,
  LogOut,
  MapPin,
  Network,
  Package,
  PartyPopper,
  ShieldCheck,
  Sliders,
  Sparkles,
  Tag,
  TrendingUp,
  Upload,
  UserCog,
  UserMinus,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { IconBoxTone } from '@/components/ui/icon-box';

export type SettingsGroupKey = 'general' | 'basic' | 'hr' | 'payroll' | 'security';

export interface SettingsEntry {
  slug: string;
  groupKey: SettingsGroupKey;
  icon: LucideIcon;
  tone: IconBoxTone;
}

export const SETTINGS_GROUP_ORDER: SettingsGroupKey[] = [
  'general',
  'basic',
  'hr',
  'payroll',
  'security',
];

export const SETTINGS_ENTRIES: SettingsEntry[] = [
  { slug: 'general', groupKey: 'general', icon: Sliders, tone: 'slate' },
  { slug: 'notifications', groupKey: 'general', icon: Bell, tone: 'slate' },
  { slug: 'integrations', groupKey: 'general', icon: Link2, tone: 'slate' },
  { slug: 'import', groupKey: 'general', icon: Download, tone: 'slate' },
  { slug: 'export', groupKey: 'general', icon: Upload, tone: 'slate' },
  { slug: 'billing', groupKey: 'general', icon: CreditCard, tone: 'slate' },

  { slug: 'home', groupKey: 'basic', icon: Home, tone: 'blue' },
  { slug: 'calendars', groupKey: 'basic', icon: CalendarDays, tone: 'blue' },
  { slug: 'positions', groupKey: 'basic', icon: Briefcase, tone: 'blue' },
  { slug: 'seniority-level', groupKey: 'basic', icon: TrendingUp, tone: 'blue' },
  { slug: 'departments', groupKey: 'basic', icon: Building2, tone: 'blue' },
  { slug: 'divisions', groupKey: 'basic', icon: Network, tone: 'blue' },
  { slug: 'locations', groupKey: 'basic', icon: MapPin, tone: 'blue' },
  { slug: 'holiday-policies', groupKey: 'basic', icon: PartyPopper, tone: 'blue' },
  { slug: 'work-types', groupKey: 'basic', icon: Clock, tone: 'blue' },
  { slug: 'gender', groupKey: 'basic', icon: Users, tone: 'blue' },
  { slug: 'skills', groupKey: 'basic', icon: Sparkles, tone: 'blue' },
  { slug: 'forms', groupKey: 'basic', icon: ClipboardList, tone: 'blue' },

  { slug: 'absence-policies', groupKey: 'hr', icon: CalendarOff, tone: 'orange' },
  { slug: 'work-schedules', groupKey: 'hr', icon: CalendarClock, tone: 'orange' },
  { slug: 'onboarding', groupKey: 'hr', icon: UserPlus, tone: 'orange' },
  { slug: 'offboarding', groupKey: 'hr', icon: UserMinus, tone: 'orange' },
  { slug: 'probation-policies', groupKey: 'hr', icon: ShieldCheck, tone: 'orange' },
  { slug: 'termination-reasons', groupKey: 'hr', icon: FileWarning, tone: 'orange' },
  { slug: 'termination-types', groupKey: 'hr', icon: LogOut, tone: 'orange' },
  { slug: 'documents', groupKey: 'hr', icon: FileText, tone: 'orange' },
  { slug: 'people-data', groupKey: 'hr', icon: Database, tone: 'orange' },
  { slug: 'asset-fields', groupKey: 'hr', icon: Tag, tone: 'orange' },
  { slug: 'asset-categories', groupKey: 'hr', icon: Package, tone: 'orange' },

  { slug: 'compensation', groupKey: 'payroll', icon: Wallet, tone: 'teal' },

  { slug: 'roles', groupKey: 'security', icon: UserCog, tone: 'yellow' },
  { slug: 'authentication', groupKey: 'security', icon: KeyRound, tone: 'yellow' },
];

export function findSettingsEntry(slug: string): SettingsEntry | undefined {
  return SETTINGS_ENTRIES.find((entry) => entry.slug === slug);
}
