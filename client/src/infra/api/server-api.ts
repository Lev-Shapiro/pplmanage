import { cookies } from 'next/headers';
import type { PersonProfileDto, SessionUserDto, TaskDetailDto } from '@/api/model';
import { SESSION_COOKIE_NAME } from '@/shared/session-cookie';

export function getServerApiBaseUrl(): string {
  const baseUrl = process.env.SERVER_API_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) {
    throw new Error('SERVER_API_URL or NEXT_PUBLIC_API_URL must be set');
  }
  return baseUrl;
}

export async function fetchSessionUser(): Promise<SessionUserDto | null> {
  const sessionCookie = (await cookies()).get(SESSION_COOKIE_NAME)?.value;

  if (!sessionCookie) {
    return null;
  }

  const response = await fetch(new URL('/auth/session', getServerApiBaseUrl()), {
    cache: 'no-store',
    headers: { Cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}` },
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as SessionUserDto;
}

export async function fetchTaskDetail(id: string): Promise<TaskDetailDto | null> {
  const sessionCookie = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const response = await fetch(new URL(`/tasks/${id}`, getServerApiBaseUrl()), {
    cache: 'no-store',
    headers: sessionCookie ? { Cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}` } : undefined,
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch task ${id}: ${response.status}`);
  }

  return (await response.json()) as TaskDetailDto;
}

export async function fetchPersonProfile(id: string): Promise<PersonProfileDto | null> {
  const sessionCookie = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const response = await fetch(new URL(`/people/${id}`, getServerApiBaseUrl()), {
    cache: 'no-store',
    headers: sessionCookie ? { Cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}` } : undefined,
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch person ${id}: ${response.status}`);
  }

  return (await response.json()) as PersonProfileDto;
}
