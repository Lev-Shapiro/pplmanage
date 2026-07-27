'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import type { TaskDetailDto } from '@/api/model';
import {
  getTasksControllerCountsQueryKey,
  getTasksControllerGetByIdQueryKey,
  getTasksControllerListQueryKey,
  useTasksControllerAddComment,
  useTasksControllerComplete,
  useTasksControllerGetById,
  useTasksControllerIncomplete,
  useTasksControllerRemove,
} from '@/api/tasks/tasks';
import { useRouter } from '@/i18n/navigation';
import { Card, CardBody } from '@/components/ui/card';
import { TaskActivityFeed } from './task-activity-feed';
import { TaskDetailHeader } from './task-detail-header';
import { TaskDetailSidebar } from './task-detail-sidebar';
import { NewTaskDialog } from './new-task-dialog';

export interface TaskDetailViewProps {
  initialTask: TaskDetailDto;
}

export function TaskDetailView({ initialTask }: TaskDetailViewProps) {
  const t = useTranslations('Tasks');
  const router = useRouter();
  const queryClient = useQueryClient();

  const [showAllActivity, setShowAllActivity] = useState(true);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const detailQuery = useTasksControllerGetById(
    initialTask.id,
    showAllActivity ? undefined : { kind: 'COMMENTED' },
  );
  const task = detailQuery.data?.data ?? initialTask;

  function invalidateTaskQueries() {
    void queryClient.invalidateQueries({ queryKey: getTasksControllerGetByIdQueryKey(initialTask.id) });
    void queryClient.invalidateQueries({ queryKey: getTasksControllerListQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getTasksControllerCountsQueryKey() });
  }

  const completeTask = useTasksControllerComplete({ mutation: { onSuccess: invalidateTaskQueries } });
  const incompleteTask = useTasksControllerIncomplete({ mutation: { onSuccess: invalidateTaskQueries } });
  const addComment = useTasksControllerAddComment({ mutation: { onSuccess: invalidateTaskQueries } });
  const removeTask = useTasksControllerRemove({
    mutation: {
      onSuccess: () => {
        invalidateTaskQueries();
        router.push('/tasks');
      },
    },
  });

  function handleDelete() {
    if (!window.confirm(t('deleteConfirm'))) return;
    removeTask.mutate({ id: task.id });
  }

  return (
    <div className="mx-auto flex w-full flex-1 flex-col gap-4 p-6 xl:max-w-[1130px]">
      <TaskDetailHeader
        task={task}
        onComplete={() => completeTask.mutate({ id: task.id })}
        onReopen={() => incompleteTask.mutate({ id: task.id })}
        onEdit={() => setIsEditOpen(true)}
        onDelete={handleDelete}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="flex flex-col gap-4 md:col-span-3">
          <Card>
            <CardBody
              data-testid="task-detail-description"
              className="text-sm text-ink [&_a]:text-link [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: task.descriptionHtml ?? '' }}
            />
          </Card>

          <TaskActivityFeed
            activity={task.activity}
            showAllActivity={showAllActivity}
            onShowAllActivityChange={setShowAllActivity}
            onAddComment={(bodyHtml) => addComment.mutateAsync({ id: task.id, data: { body: bodyHtml } })}
            isAddingComment={addComment.isPending}
          />
        </div>

        <div className="md:col-span-1">
          <TaskDetailSidebar task={task} />
        </div>
      </div>

      {isEditOpen && <NewTaskDialog open task={task} onClose={() => setIsEditOpen(false)} />}
    </div>
  );
}
