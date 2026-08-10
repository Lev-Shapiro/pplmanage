import { notFound } from 'next/navigation';
import { fetchPersonProfile } from '@/infra/api/server-api';
import { PersonProfileView } from '@/components/people/person-profile-view';

export const dynamic = 'force-dynamic';

export default async function PersonProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const person = await fetchPersonProfile(id);

  if (!person) {
    notFound();
  }

  return <PersonProfileView initialPerson={person} />;
}
