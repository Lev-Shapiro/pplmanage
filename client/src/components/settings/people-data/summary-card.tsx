import { Eye } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SummaryChipDto } from '@/api/model';
import { Card } from '@/components/ui/card';

export interface SummaryCardProps {
  chips: SummaryChipDto[];
}

export function SummaryCard({ chips }: SummaryCardProps) {
  const t = useTranslations('Settings.peopleData');

  return (
    <Card>
      <div className="px-4 py-3">
        <p className="text-[15px] font-semibold text-ink">{t('summaryTitle')}</p>
        <p className="text-[13px] text-muted">{t('summaryDescription')}</p>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3">
        {chips.map((chip) => (
          <span
            key={chip.fieldId}
            className="inline-flex items-center gap-1 rounded-[4px] bg-tone-teal/15 px-2 py-1 text-[11px] text-tone-teal"
          >
            <Eye size={11} aria-hidden="true" />
            {chip.name}
          </span>
        ))}
      </div>
    </Card>
  );
}
