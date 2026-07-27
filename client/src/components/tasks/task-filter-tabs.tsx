'use client';

import { useTranslations } from 'next-intl';
import { cn } from '@/shared/cn';
import { Skeleton } from '@/components/ui/skeleton';

export type TaskFilter = 'todo' | 'created' | 'completed';

export interface TaskFilterTabsProps {
  active: TaskFilter;
  todoCount: number | null;
  onChange: (filter: TaskFilter) => void;
}

const TABS: { filter: TaskFilter; testId: string; labelKey: 'tabTodo' | 'tabCreated' | 'tabCompleted' }[] = [
  { filter: 'todo', testId: 'task-tab-todo', labelKey: 'tabTodo' },
  { filter: 'created', testId: 'task-tab-created', labelKey: 'tabCreated' },
  { filter: 'completed', testId: 'task-tab-completed', labelKey: 'tabCompleted' },
];

export function TaskFilterTabs({ active, todoCount, onChange }: TaskFilterTabsProps) {
  const t = useTranslations('Tasks');

  return (
    <div className="inline-flex w-fit shrink-0 self-start divide-x divide-border-strong overflow-hidden rounded-md border border-border-strong sm:self-auto">
      {TABS.map(({ filter, testId, labelKey }) => {
        const isActive = filter === active;
        return (
          <button
            key={filter}
            type="button"
            data-testid={testId}
            onClick={() => onChange(filter)}
            className={cn(
              'flex items-center gap-1.5 border-b-[3px] px-3 py-[11px] text-[14px] font-semibold transition-colors',
              isActive ? 'border-primary bg-field text-ink' : 'border-transparent bg-surface text-ink',
            )}
          >
            {t(labelKey)}
            {filter === 'todo' &&
              (todoCount === null ? (
                <Skeleton className="h-5 w-6 rounded-[6px]" />
              ) : (
                <span
                  data-testid="task-todo-count"
                  className="inline-flex items-center justify-center rounded-[6px] bg-primary px-2 py-[4.2px] text-[12px] font-semibold text-white"
                >
                  {todoCount}
                </span>
              ))}
          </button>
        );
      })}
    </div>
  );
}
