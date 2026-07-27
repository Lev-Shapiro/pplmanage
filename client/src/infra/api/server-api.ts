import type { TaskDetailDto } from '@/api/model';

export function getServerApiBaseUrl(): string {
  const baseUrl = process.env.SERVER_API_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) {
    throw new Error('SERVER_API_URL or NEXT_PUBLIC_API_URL must be set');
  }
  return baseUrl;
}

export async function fetchTaskDetail(id: string): Promise<TaskDetailDto | null> {
  const response = await fetch(new URL(`/tasks/${id}`, getServerApiBaseUrl()), { cache: 'no-store' });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch task ${id}: ${response.status}`);
  }

  return (await response.json()) as TaskDetailDto;
}
