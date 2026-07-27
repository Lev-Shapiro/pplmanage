'use client';

import { Gift } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEmployeesControllerAnniversaries } from '@/api/employees/employees';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardBody } from '@/components/ui/card';
import { IconBox } from '@/components/ui/icon-box';

export function AnniversariesCard() {
  const t = useTranslations('Home');
  const anniversariesQuery = useEmployeesControllerAnniversaries();
  const entries = anniversariesQuery.data?.data ?? [];

  return (
    <Card data-testid="anniversaries-card">
      <div className="flex items-center justify-between rounded-t-card border-b border-border bg-canvas/40 px-4 py-3">
        <IconBox icon={Gift} tone="slate" />
        <Badge>{entries.length}</Badge>
      </div>
      <CardBody className="flex flex-col gap-3">
        {entries.length === 0 ? (
          <p className="text-[13px] text-muted">{t('anniversariesEmpty')}</p>
        ) : (
          <>
            <span className="text-[13px] font-semibold text-ink">{t('anniversariesTitle')}</span>
            <div className="flex items-center">
              {entries.map((entry, index) => (
                <Avatar
                  key={entry.employee.id}
                  name={entry.employee.fullName}
                  src={entry.employee.avatarUrl}
                  size={32}
                  className={index === 0 ? 'ring-2 ring-surface' : '-ml-2 ring-2 ring-surface'}
                />
              ))}
            </div>
          </>
        )}
      </CardBody>
    </Card>
  );
}
