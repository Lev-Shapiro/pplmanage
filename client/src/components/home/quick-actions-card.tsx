'use client';

import { CalendarPlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { IconBox } from '@/components/ui/icon-box';
import { useRequestTimeOff } from '@/components/time-off/request-time-off-dialog';
import { useIsHydrated } from '@/shared/use-is-hydrated';

export function QuickActionsCard() {
  const t = useTranslations('Home');
  const isHydrated = useIsHydrated();
  const { openRequestTimeOff } = useRequestTimeOff();

  return (
    <Card data-testid="quick-actions-card">
      <CardHeader iconBox={<IconBox icon={CalendarPlus} tone="yellow" />} title={t('quickActionsTitle')} />
      <CardBody>
        {/* disabled pre-hydration: a click here would otherwise silently do nothing */}
        <Button variant="secondary" onClick={openRequestTimeOff} disabled={!isHydrated}>
          {t('requestTimeOff')}
        </Button>
      </CardBody>
    </Card>
  );
}
