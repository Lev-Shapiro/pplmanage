import type { ReactNode } from 'react';
import { redirect } from '@/i18n/navigation';
import { fetchSessionUser } from '@/infra/api/server-api';

export const dynamic = 'force-dynamic';

export default async function SettingsLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const sessionUser = await fetchSessionUser();

  if (!sessionUser?.isAdmin) {
    redirect({ href: '/', locale });
  }

  return children;
}
