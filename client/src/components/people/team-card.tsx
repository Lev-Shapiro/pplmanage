'use client';

import { useTranslations } from 'next-intl';
import type { TeamCardDto } from '@/api/model';
import { AvatarStack } from '@/components/people/avatar-stack';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export interface TeamCardProps {
  team: TeamCardDto;
}

export function TeamCard({ team }: TeamCardProps) {
  const t = useTranslations('Teams');
  const membersLabelId = `team-members-label-${team.id}`;

  return (
    <Card className="grid grid-cols-2 gap-x-4 gap-y-4 p-4">
      <div className="col-span-2 border-b border-border pb-3">
        <span className="text-[15px] font-semibold text-ink">{team.name}</span>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[12px] font-semibold text-muted">{t('teamLead')}</span>
        {team.lead ? (
          <div className="flex items-center gap-2">
            <Avatar name={team.lead.fullName} size={40} />
            <div className="flex flex-col">
              <span className="text-sm font-medium text-ink">{team.lead.fullName}</span>
              <span className="text-[12px] text-muted">{team.lead.position ?? '—'}</span>
            </div>
          </div>
        ) : (
          <Button type="button" variant="secondary" size="sm">
            {t('assignTeamLead')}
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[12px] font-semibold text-muted">{t('memberCount', { count: team.memberCount })}</span>
        <span id={membersLabelId} className="sr-only">
          {t('teamMembersLabel')}
        </span>
        <AvatarStack members={team.members} ariaLabelledBy={membersLabelId} />
      </div>
    </Card>
  );
}
