import { notFound } from 'next/navigation';
import { fetchTaskDetail } from '@/infra/api/server-api';
import { TaskDetailView } from '@/components/tasks/task-detail-view';

export const dynamic = 'force-dynamic';

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const task = await fetchTaskDetail(id);

  if (!task) {
    notFound();
  }

  return <TaskDetailView initialTask={task} />;
}
