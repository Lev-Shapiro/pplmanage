import {
  BookOpen,
  Calendar,
  CheckSquare,
  ClipboardList,
  FileText,
  Home,
  Inbox,
  Package,
  Users,
  type LucideIcon,
} from 'lucide-react';

export type NavLabelKey =
  | 'home'
  | 'inbox'
  | 'people'
  | 'calendar'
  | 'requests'
  | 'tasks'
  | 'documents'
  | 'assets'
  | 'knowledgeBase';

export interface NavItem {
  href: string;
  labelKey: NavLabelKey;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/', labelKey: 'home', icon: Home },
  { href: '/inbox', labelKey: 'inbox', icon: Inbox },
  { href: '/people', labelKey: 'people', icon: Users },
  { href: '/calendar', labelKey: 'calendar', icon: Calendar },
  { href: '/requests', labelKey: 'requests', icon: ClipboardList },
  { href: '/tasks', labelKey: 'tasks', icon: CheckSquare },
  { href: '/documents', labelKey: 'documents', icon: FileText },
  { href: '/assets', labelKey: 'assets', icon: Package },
  { href: '/knowledge-base', labelKey: 'knowledgeBase', icon: BookOpen },
];

export type PeopleSubmenuLabelKey = 'directory' | 'teams' | 'orgChart';

export interface PeopleSubmenuItem {
  href: string;
  labelKey: PeopleSubmenuLabelKey;
}

export const PEOPLE_SUBMENU_ITEMS: PeopleSubmenuItem[] = [
  { href: '/people/directory', labelKey: 'directory' },
  { href: '/people/teams', labelKey: 'teams' },
  { href: '/people/org-chart', labelKey: 'orgChart' },
];
