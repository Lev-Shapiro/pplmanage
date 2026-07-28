'use client';

import { Suspense, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  getTasksControllerCountsQueryKey,
  getTasksControllerListQueryKey,
  useTasksControllerComplete,
  useTasksControllerCounts,
  useTasksControllerIncomplete,
  useTasksControllerList,
} from '@/api/tasks/tasks';
import { useRouter } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SearchInput } from '@/components/ui/search-input';
import { TaskFilterTabs, type TaskFilter } from '@/components/tasks/task-filter-tabs';
import { TaskList } from '@/components/tasks/task-list';
import { NewTaskDialog } from '@/components/tasks/new-task-dialog';

const SEARCH_DEBOUNCE_MS = 250;

function isTaskFilter(value: string | null): value is TaskFilter {
  return value === 'created' || value === 'completed';
}

function TasksPageContent() {
  const t = useTranslations('Tasks');
  const router = useRouter();
  const searchParams = useSearchParams();

  const filterParam = searchParams.get('filter');
  const filter: TaskFilter = isTaskFilter(filterParam) ? filterParam : 'todo';
  const initialSearch = searchParams.get('search') ?? '';

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [isNewTaskOpen, setIsNewTaskOpen] = useState(false);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      const trimmed = searchInput.trim();
      setDebouncedSearch(trimmed);
      if (trimmed === (searchParams.get('search') ?? '')) return;
      const query: Record<string, string> = {};
      if (filter !== 'todo') query.filter = filter;
      if (trimmed) query.search = trimmed;
      router.replace({ pathname: '/tasks', query });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [searchInput, filter, router, searchParams]);

  function handleFilterChange(nextFilter: TaskFilter) {
    const query: Record<string, string> = {};
    if (nextFilter !== 'todo') query.filter = nextFilter;
    if (debouncedSearch) query.search = debouncedSearch;
    router.push({ pathname: '/tasks', query });
  }

  const queryClient = useQueryClient();
  const tasksQuery = useTasksControllerList({ filter, search: debouncedSearch || undefined });
  const countsQuery = useTasksControllerCounts();

  function invalidateTasks() {
    void queryClient.invalidateQueries({ queryKey: getTasksControllerListQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getTasksControllerCountsQueryKey() });
  }

  const completeTask = useTasksControllerComplete({ mutation: { onSuccess: invalidateTasks } });
  const incompleteTask = useTasksControllerIncomplete({ mutation: { onSuccess: invalidateTasks } });

  const tasks = tasksQuery.data?.data ?? [];
  const todoCount = countsQuery.isPending ? null : (countsQuery.data?.data.todo ?? 0);

  return (
    <div className="mx-auto flex w-full flex-1 flex-col gap-4 p-6 xl:max-w-[1130px]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-[20px] font-semibold text-ink">{t('title')}</h1>
        <Button
          variant="primary"
          size="lg"
          radius="md"
          icon={Plus}
          className="self-end sm:self-auto"
          onClick={() => setIsNewTaskOpen(!isNewTaskOpen)}
        >
          {t('newTask')}
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          id="tasks-search"
          label={t('searchLabel')}
          value={searchInput}
          onChange={setSearchInput}
          placeholder={t('searchPlaceholder')}
          data-testid="task-search-input"
          className="min-w-0 flex-1"
        />
        <TaskFilterTabs active={filter} todoCount={todoCount} onChange={handleFilterChange} />
      </div>

      <Card>
        <TaskList
          tasks={tasks}
          filter={filter}
          isLoading={tasksQuery.isPending}
          onComplete={(id) => completeTask.mutate({ id })}
          onReopen={(id) => incompleteTask.mutate({ id })}
        />
      </Card>

      <NewTaskDialog open={isNewTaskOpen} onClose={() => setIsNewTaskOpen(false)} />
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={null}>
      <TasksPageContent />
    </Suspense>
  );
}
