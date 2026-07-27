'use client';

import type { ReactNode } from 'react';
import { Calendar, ListChecks } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { TaskDetailDto } from '@/api/model';
import { Avatar } from '@/components/ui/avatar';
import { Card, CardBody } from '@/components/ui/card';
import { IconBox } from '@/components/ui/icon-box';
import { formatDueBadge, formatLongDateTime } from './task-dates';

export interface TaskDetailSidebarProps {
  task: TaskDetailDto;
}

const DATE_BADGE_CLASSES =
  'inline-flex items-center gap-1 rounded-[2px] bg-border-strong px-2 py-[2px] text-[10px] font-semibold text-muted ring-1 ring-inset ring-border-strong';
const COMPLETED_BADGE_CLASSES =
  'inline-flex items-center gap-1 rounded-[2px] bg-tone-teal/15 px-2 py-[2px] text-[10px] font-semibold text-tone-teal ring-1 ring-inset ring-tone-teal/30';

function SidebarField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <dl className="flex flex-col gap-1">
      <dt className="text-[12px] font-semibold text-muted">{label}</dt>
      <dd className="flex items-center gap-2 text-sm text-ink">{children}</dd>
    </dl>
  );
}

export function TaskDetailSidebar({ task }: TaskDetailSidebarProps) {
  const t = useTranslations('Tasks');
  const locale = useLocale();

  const typeLabel = task.type === 'WORKFLOW' ? t('typeWorkflow') : t('typeTask');

  return (
    <Card data-testid="task-detail-sidebar">
      <CardBody className="flex flex-col gap-4">
        <SidebarField label={t('sidebarType')}>
          <IconBox icon={ListChecks} tone="yellow" size={24} />
          {typeLabel}
        </SidebarField>

        <SidebarField label={t('sidebarAssignee')}>
          <Avatar name={task.assignee.fullName} src={task.assignee.avatarUrl} size={24} />
          {task.assignee.fullName}
        </SidebarField>

        {task.completedBy && (
          <SidebarField label={t('sidebarCompletedBy')}>
            <Avatar name={task.completedBy.fullName} src={task.completedBy.avatarUrl} size={24} />
            {task.completedBy.fullName}
          </SidebarField>
        )}

        {task.associatedTo && (
          <SidebarField label={t('sidebarAssociatedTo')}>
            <Avatar name={task.associatedTo.fullName} src={task.associatedTo.avatarUrl} size={24} />
            {task.associatedTo.fullName}
          </SidebarField>
        )}

        <SidebarField label={t('sidebarStartsOn')}>
          <span className={DATE_BADGE_CLASSES}>
            <Calendar size={11} aria-hidden="true" />
            {formatDueBadge(task.startsOn, locale)}
          </span>
        </SidebarField>

        {task.dueOn && (
          <SidebarField label={t('sidebarDueOn')}>
            <span className={DATE_BADGE_CLASSES}>
              <Calendar size={11} aria-hidden="true" />
              {formatDueBadge(task.dueOn, locale)}
            </span>
          </SidebarField>
        )}

        {task.completedAt && (
          <SidebarField label={t('sidebarCompletedAt')}>
            <span className={COMPLETED_BADGE_CLASSES}>
              <Calendar size={11} aria-hidden="true" />
              {formatLongDateTime(task.completedAt, locale)}
            </span>
          </SidebarField>
        )}
      </CardBody>
    </Card>
  );
}
