'use client';

import { Calendar, Check, ListChecks, MessageSquare, RotateCcw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { TaskDto } from '@/api/model';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { IconBox } from '@/components/ui/icon-box';
import { formatDueBadge } from './task-dates';
import type { TaskFilter } from './task-filter-tabs';

export interface TaskRowProps {
  task: TaskDto;
  filter: TaskFilter;
  onComplete: () => void;
  onReopen: () => void;
}

export function TaskRow({ task, filter, onComplete, onReopen }: TaskRowProps) {
  const t = useTranslations('Tasks');
  const locale = useLocale();

  const typeLabel = task.type === 'WORKFLOW' ? t('typeWorkflow') : t('typeTask');
  const showDueBadge = filter === 'todo' && Boolean(task.dueOn);

  return (
    <div data-testid="task-row" className="flex items-start gap-3 border-b border-border px-4 py-3 last:border-b-0">
      <span title={typeLabel} className="mt-0.5">
        <IconBox icon={ListChecks} tone="yellow" size={24} />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Link href={`/tasks/${task.id}`} className="text-sm font-semibold text-ink hover:underline sm:truncate">
          {task.title}
        </Link>
        {task.descriptionText && <p className="text-[12px] text-muted sm:truncate">{task.descriptionText}</p>}
        <div className="flex items-center gap-3 text-[12px] text-muted">
          <span className="inline-flex items-center gap-1">
            <MessageSquare size={12} aria-hidden="true" />
            <span data-testid="task-row-comment-count">{task.commentCount}</span>
          </span>
          {showDueBadge && task.dueOn && (
            <span
              data-testid="task-row-due-badge"
              className="inline-flex items-center gap-1 rounded-[2px] bg-border-strong px-2 py-[2px] text-[10px] font-semibold text-muted ring-1 ring-inset ring-border-strong"
            >
              <Calendar size={11} aria-hidden="true" />
              {formatDueBadge(task.dueOn, locale)}
            </span>
          )}
        </div>
      </div>

      <div className="shrink-0">
        {filter === 'todo' && (
          <Button variant="secondary" radius="md" icon={Check} onClick={onComplete}>
            {t('completeTask')}
          </Button>
        )}
        {filter === 'completed' && (
          <Button variant="secondary" radius="md" icon={RotateCcw} onClick={onReopen}>
            {t('reopenTask')}
          </Button>
        )}
      </div>
    </div>
  );
}
