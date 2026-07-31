import { Link } from '@/i18n/navigation';
import { Card } from '@/components/ui/card';
import { IconBox } from '@/components/ui/icon-box';
import type { SettingsEntry } from './settings-entries';

export interface SettingsGroupCardProps {
  heading: string;
  entries: SettingsEntry[];
  labelFor: (entry: SettingsEntry) => string;
}

export function SettingsGroupCard({ heading, entries, labelFor }: SettingsGroupCardProps) {
  return (
    <Card className="p-4">
      <h2 className="mb-3 text-[15px] font-semibold text-ink">{heading}</h2>
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((entry) => (
          <Link
            key={entry.slug}
            href={`/settings/${entry.slug}`}
            prefetch={false}
            className="flex items-center gap-2 rounded-[4px] px-1 py-1 text-sm text-ink hover:bg-canvas"
          >
            <IconBox icon={entry.icon} tone={entry.tone} size={24} tinted />
            <span>{labelFor(entry)}</span>
          </Link>
        ))}
      </div>
    </Card>
  );
}
