import { redirect } from '@/i18n/navigation';

export default async function PeoplePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect({ href: '/people/directory', locale });
}
