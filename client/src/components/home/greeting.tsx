'use client';

import { useTranslations } from 'next-intl';
import { useMeControllerGetMe } from '@/api/me/me';
import { Avatar } from '@/components/ui/avatar';
import { useIsHydrated } from '@/shared/use-is-hydrated';

type GreetingPeriod = 'morning' | 'afternoon' | 'evening';

const GREETING_KEYS: Record<GreetingPeriod, 'greetingMorning' | 'greetingAfternoon' | 'greetingEvening'> = {
  morning: 'greetingMorning',
  afternoon: 'greetingAfternoon',
  evening: 'greetingEvening',
};

const GREETING_EMOJIS: Record<GreetingPeriod, string> = {
  morning: '🌅',
  afternoon: '☀️',
  evening: '🌆',
};

function periodForHour(hour: number): GreetingPeriod {
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export function Greeting() {
  const t = useTranslations('Home');
  const isHydrated = useIsHydrated();
  const meQuery = useMeControllerGetMe();
  const fullName = meQuery.data?.data.fullName ?? '';
  const firstName = fullName.split(' ')[0] ?? '';
  const avatarUrl = meQuery.data?.data.avatarUrl;

  const period = isHydrated ? periodForHour(new Date().getHours()) : null;

  return (
    <div className="flex items-center gap-3">
      <Avatar name={fullName} src={avatarUrl} size={32} />
      <h1 className="text-2xl font-bold text-ink">
        {period ? t(GREETING_KEYS[period], { name: firstName }) : t('greetingNeutral', { name: firstName })}
      </h1>
      {period && (
        <span aria-hidden="true" className="text-2xl">
          {GREETING_EMOJIS[period]}
        </span>
      )}
    </div>
  );
}
