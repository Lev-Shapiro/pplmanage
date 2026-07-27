'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { TaskActivityDto } from '@/api/model';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { useRelativeTime } from '@/shared/relative-time';
import { formatLongDateTime } from './task-dates';
import { TaskCommentComposer } from './task-comment-composer';

export interface TaskActivityFeedProps {
  activity: TaskActivityDto[];
  showAllActivity: boolean;
  onShowAllActivityChange: (value: boolean) => void;
  onAddComment: (bodyHtml: string) => Promise<unknown>;
  isAddingComment: boolean;
}

const ACTIVITY_PHRASE_KEYS = {
  CREATED: 'activityCreated',
  COMPLETED: 'activityCompleted',
  REOPENED: 'activityReopened',
} as const;

interface ActivityItemProps {
  activity: TaskActivityDto;
  locale: string;
  t: ReturnType<typeof useTranslations>;
}

function ActivityItem({ activity, locale, t }: ActivityItemProps) {
  const relativeTime = useRelativeTime(activity.createdAt);
  const absoluteTime = formatLongDateTime(activity.createdAt, locale);
  const phraseKey = activity.kind === 'COMMENTED' ? null : ACTIVITY_PHRASE_KEYS[activity.kind];

  return (
    <li data-testid="task-detail-activity-item" className="relative pl-5">
      <span className="absolute left-[-1px] top-1.5 h-2 w-2 -translate-x-1/2 rounded-full bg-border-strong" aria-hidden="true" />
      <div className="flex flex-wrap items-center gap-1 text-sm">
        {activity.actor ? (
          <span className="font-medium text-link">{activity.actor.fullName}</span>
        ) : (
          <span className="font-medium text-ink">{t('activitySystemActor')}</span>
        )}
        {phraseKey && <span className="text-ink">{t(phraseKey)}</span>}
        <span className="text-muted">·</span>
        <span title={absoluteTime} className="text-[12px] text-muted">
          {relativeTime ?? absoluteTime}
        </span>
      </div>
      {activity.kind === 'COMMENTED' && activity.commentBodyHtml && (
        <div
          className="mt-1 text-sm text-ink [&_a]:text-link [&_a]:underline"
          dangerouslySetInnerHTML={{ __html: activity.commentBodyHtml }}
        />
      )}
    </li>
  );
}

export function TaskActivityFeed({
  activity,
  showAllActivity,
  onShowAllActivityChange,
  onAddComment,
  isAddingComment,
}: TaskActivityFeedProps) {
  const t = useTranslations('Tasks');
  const locale = useLocale();

  return (
    <Card>
      <CardHeader
        title={t('activityHeading')}
        action={
          <div className="flex items-center gap-2">
            <input
              id="task-detail-show-all-activity"
              type="checkbox"
              checked={showAllActivity}
              onChange={(event) => onShowAllActivityChange(event.target.checked)}
              className="accent-primary"
            />
            <label htmlFor="task-detail-show-all-activity" className="text-[13px] text-ink">
              {t('showAllActivity')}
            </label>
          </div>
        }
      />
      <CardBody data-testid="task-detail-activity-feed" className="flex flex-col gap-4">
        <ol className="flex flex-col gap-4 border-l border-border pl-4">
          {activity.map((item) => (
            <ActivityItem key={item.id} activity={item} locale={locale} t={t} />
          ))}
        </ol>
        <TaskCommentComposer onSubmit={onAddComment} isSubmitting={isAddingComment} />
      </CardBody>
    </Card>
  );
}
