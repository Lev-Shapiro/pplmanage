'use client';

import { useTranslations } from 'next-intl';
import type { TeamMemberDto } from '@/api/model';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/shared/cn';

const MAX_VISIBLE_AVATARS = 6;

export interface AvatarStackProps {
  members: TeamMemberDto[];
  ariaLabelledBy?: string;
  className?: string;
}

export function AvatarStack({ members, ariaLabelledBy, className }: AvatarStackProps) {
  const t = useTranslations('Teams');
  const visibleMembers = members.slice(0, MAX_VISIBLE_AVATARS);
  const overflowCount = members.length - visibleMembers.length;

  return (
    <div aria-labelledby={ariaLabelledBy} className={cn('flex items-center -space-x-1', className)}>
      {visibleMembers.map((member) => (
        <Avatar
          key={member.id}
          name={member.fullName}
          src={member.avatarUrl}
          size={32}
          className="ring-2 ring-surface"
        />
      ))}
      {overflowCount > 0 && (
        <span className="relative z-10 inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-field px-1.5 text-[11px] font-semibold text-muted ring-2 ring-surface">
          {t('moreMembers', { count: overflowCount })}
        </span>
      )}
    </div>
  );
}
