'use client';

import { Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';

export interface ShareCalendarDialogProps {
  open: boolean;
  onClose: () => void;
  eventType?: string;
}

function buildIcalUrl(eventType: string | undefined, scheme: 'https' | 'webcal'): string {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? '';
  const url = new URL(`${baseUrl}/calendar/ical`);
  if (eventType) {
    url.searchParams.set('type', eventType);
  }
  return scheme === 'webcal' ? `webcal://${url.host}${url.pathname}${url.search}` : url.toString();
}

export function ShareCalendarDialog({ open, onClose, eventType }: ShareCalendarDialogProps) {
  const t = useTranslations('Calendar');
  const icalUrl = buildIcalUrl(eventType, 'https');
  const subscribeUrl = buildIcalUrl(eventType, 'webcal');

  function handleCopy() {
    navigator.clipboard.writeText(icalUrl);
  }

  return (
    <Dialog open={open} onClose={onClose} title={t('shareTitle')} closeLabel={t('closeDialog')}>
      <div className="flex flex-col gap-4">
        <p className="rounded-md border border-primary bg-primary-soft p-3 text-sm text-ink">{t('shareNote')}</p>
        <div className="flex flex-col gap-1">
          <label htmlFor="calendar-ical-url" className="text-[12px] font-semibold text-muted">
            {t('shareIcalLabel')}
          </label>
          <div className="flex items-center gap-2">
            <input
              id="calendar-ical-url"
              readOnly
              value={icalUrl}
              className="w-full rounded-md border border-border bg-field px-3 py-2 text-ink"
            />
            <Button variant="secondary" size="icon" icon={Copy} aria-label={t('shareCopy')} onClick={handleCopy} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] font-semibold text-muted">{t('shareApple')}</span>
          <Button variant="secondary" className="w-full" onClick={() => window.location.assign(subscribeUrl)}>
            {t('shareSubscribe')}
          </Button>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] font-semibold text-muted">{t('shareAndroid')}</span>
          <Button variant="secondary" className="w-full" onClick={() => window.location.assign(subscribeUrl)}>
            {t('shareSubscribe')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
