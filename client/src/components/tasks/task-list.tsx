'use client';

import { ClipboardList } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { TaskDto } from '@/api/model';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { TaskRow } from './task-row';
import type { TaskFilter } from './task-filter-tabs';

export interface TaskListProps {
  tasks: TaskDto[];
  filter: TaskFilter;
  isLoading: boolean;
  onComplete: (id: string) => void;
  onReopen: (id: string) => void;
}

const SKELETON_ROW_COUNT = 3;

function TaskListSkeleton() {
  return (
    <div data-testid="task-list-loading" className="flex flex-col">
      {Array.from({ length: SKELETON_ROW_COUNT }).map((_, index) => (
        <div key={index} className="flex items-start gap-3 border-b border-border px-4 py-3 last:border-b-0">
          <Skeleton className="h-6 w-6 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="h-7 w-24 shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function TaskList({ tasks, filter, isLoading, onComplete, onReopen }: TaskListProps) {
  const t = useTranslations('Tasks');

  if (isLoading) {
    return <TaskListSkeleton />;
  }

  if (tasks.length === 0) {
    return <EmptyState icon={ClipboardList} title={t('emptyTitle')} />;
  }

  return (
    <div className="flex flex-col">
      <p className="px-4 pb-2 pt-3 text-[12px] text-muted">
        {t.rich('countLine', {
          from: 1,
          to: tasks.length,
          total: tasks.length,
          b: (chunks) => <strong className="font-semibold text-ink">{chunks}</strong>,
        })}
      </p>
      <div className="flex flex-col">
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            filter={filter}
            onComplete={() => onComplete(task.id)}
            onReopen={() => onReopen(task.id)}
          />
        ))}
      </div>
    </div>
  );
}
