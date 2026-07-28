'use client';

import { useMemo, useState } from 'react';
import { SearchX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePeopleControllerTeams } from '@/api/people/people';
import { PeoplePageHeader } from '@/components/people/people-page-header';
import { TeamCard } from '@/components/people/team-card';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchInput } from '@/components/ui/search-input';

export default function PeopleTeamsPage() {
  const tNav = useTranslations('Nav');
  const t = useTranslations('Teams');
  const [search, setSearch] = useState('');

  const teamsQuery = usePeopleControllerTeams();
  const teams = teamsQuery.data?.data;

  const filteredTeams = useMemo(() => {
    const allTeams = teams ?? [];
    const query = search.trim().toLowerCase();
    if (!query) return allTeams;
    return allTeams.filter((team) => team.name.toLowerCase().includes(query));
  }, [teams, search]);

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <PeoplePageHeader title={tNav('teams')}>
        <SearchInput
          id="teams-search"
          label={t('searchLabel')}
          value={search}
          onChange={setSearch}
          placeholder={t('searchPlaceholder')}
          className="w-full"
        />
      </PeoplePageHeader>

      {!teamsQuery.isLoading && filteredTeams.length === 0 ? (
        <EmptyState icon={SearchX} title={t('noTeamsFoundTitle')} description={t('noTeamsFoundDescription')} />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredTeams.map((team) => (
            <TeamCard key={team.id} team={team} />
          ))}
        </div>
      )}
    </div>
  );
}
