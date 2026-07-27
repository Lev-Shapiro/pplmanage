'use client';

import { Calendar } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTimeOffControllerWhosOut } from '@/api/time-off/time-off';
import { Avatar } from '@/components/ui/avatar';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { IconBox } from '@/components/ui/icon-box';
import { getLeaveTypeIcon, getLeaveTypeTone } from '@/shared/leave-type-visuals';

export function WhosOutCard() {
  const t = useTranslations('Home');
  const whosOutQuery = useTimeOffControllerWhosOut();
  const entries = whosOutQuery.data?.data ?? [];

  return (
    <Card data-testid="whos-out-card">
      <CardHeader iconBox={<IconBox icon={Calendar} tone="yellow" />} title={t('whosOutTitle')} />
      <CardBody className="flex flex-wrap gap-2">
        {entries.length === 0 ? (
          <p className="text-[13px] text-muted">{t('whosOutEmpty')}</p>
        ) : (
          entries.map((entry) => (
            <div key={entry.employee.id} className="flex items-center gap-1 pr-2">
              <Avatar name={entry.employee.fullName} src={entry.employee.avatarUrl} size={24} />
              <IconBox
                icon={getLeaveTypeIcon(entry.leaveType.icon)}
                tone={getLeaveTypeTone(entry.leaveType.color)}
                size={24}
                tinted
              />
              <span className="text-sm text-ink">{entry.employee.fullName}</span>
            </div>
          ))
        )}
      </CardBody>
    </Card>
  );
}
