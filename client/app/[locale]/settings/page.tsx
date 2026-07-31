'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { SearchInput } from '@/components/ui/search-input';
import {
  SETTINGS_ENTRIES,
  SETTINGS_GROUP_ORDER,
  type SettingsEntry,
} from '@/components/settings/settings-entries';
import { SettingsGroupCard } from '@/components/settings/settings-group-card';

export default function SettingsPage() {
  const t = useTranslations('Settings');
  const [search, setSearch] = useState('');

  const query = search.trim().toLowerCase();
  const labelFor = (entry: SettingsEntry) => t(`entry.${entry.slug}`);

  const visibleGroups = SETTINGS_GROUP_ORDER.map((groupKey) => ({
    groupKey,
    entries: SETTINGS_ENTRIES.filter(
      (entry) =>
        entry.groupKey === groupKey &&
        (query === '' || labelFor(entry).toLowerCase().includes(query)),
    ),
  })).filter((group) => group.entries.length > 0);

  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold text-ink">{t('title')}</h1>

      <SearchInput
        id="settings-search"
        label={t('searchLabel')}
        placeholder={t('searchPlaceholder')}
        value={search}
        onChange={setSearch}
        className="rounded-md border border-link bg-surface"
      />

      <div className="flex flex-col gap-4">
        {visibleGroups.map((group) => (
          <SettingsGroupCard
            key={group.groupKey}
            heading={t(`group.${group.groupKey}`)}
            entries={group.entries}
            labelFor={labelFor}
          />
        ))}
      </div>
    </div>
  );
}
