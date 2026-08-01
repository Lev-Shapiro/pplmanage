'use client';

import { useAuthControllerSession } from '@/api/auth/auth';

export function useIsAdmin(): boolean {
  const { data } = useAuthControllerSession();

  return data?.data.isAdmin ?? false;
}
