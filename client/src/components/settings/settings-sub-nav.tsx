'use client';

import { cn } from '@/shared/cn';

export interface SettingsSubNavItem {
  key: string;
  label: string;
}

export interface SettingsSubNavProps {
  items: SettingsSubNavItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  label: string;
}

export function SettingsSubNav({ items, activeKey, onSelect, label }: SettingsSubNavProps) {
  return (
    <nav aria-label={label} className="w-full shrink-0 overflow-hidden rounded-[6px] border border-border sm:w-[240px]">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onSelect(item.key)}
          aria-current={item.key === activeKey ? 'true' : undefined}
          className={cn(
            'block w-full border-b border-border px-4 py-3 text-left text-sm last:border-b-0',
            item.key === activeKey ? 'bg-canvas font-semibold text-ink' : 'text-link hover:bg-canvas',
          )}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}
