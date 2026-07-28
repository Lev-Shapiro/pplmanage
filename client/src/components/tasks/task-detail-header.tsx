'use client';

import { Check, CheckCircle2, ChevronLeft, Circle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { TaskDetailDto } from '@/api/model';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { TaskActionsMenu } from './task-actions-menu';

export interface TaskDetailHeaderProps {
  task: TaskDetailDto;
  onComplete: () => void;
  onReopen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function TaskDetailHeader({ task, onComplete, onReopen, onEdit, onDelete }: TaskDetailHeaderProps) {
  const t = useTranslations('Tasks');
  const isCompleted = Boolean(task.completedAt);

  return (
    <div className="flex flex-col gap-3">
      <Link
        href="/tasks"
        className="inline-flex w-fit items-center gap-1 text-[13px] font-medium text-muted hover:text-ink"
      >
        <ChevronLeft size={16} aria-hidden="true" />
        {t('backLink')}
      </Link>

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {isCompleted ? (
            <span title={t('statusCompleted')} className="shrink-0">
              <CheckCircle2 size={24} aria-hidden="true" className="text-tone-teal" />
            </span>
          ) : (
            <span title={t('statusIncomplete')} className="shrink-0">
              <Circle size={24} aria-hidden="true" className="text-muted" />
            </span>
          )}
          <h1 data-testid="task-detail-title" className="truncate text-lg font-medium text-ink">
            {task.title}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {isCompleted ? (
            <Button
              variant="secondary"
              radius="md"
              icon={RotateCcw}
              onClick={onReopen}
              className="bg-surface text-ink shadow-card ring-1 ring-inset ring-border-strong hover:bg-surface"
            >
              {t('reopenTask')}
            </Button>
          ) : (
            <>
              <TaskActionsMenu onEdit={onEdit} onDelete={onDelete} />
              <Button variant="primary" radius="md" icon={Check} onClick={onComplete}>
                {t('completeTask')}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
