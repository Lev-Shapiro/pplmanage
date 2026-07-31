'use client';

import { useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { useItemsControllerCreate, useItemsControllerFindAll } from '@/api/items/items';
import { useIsHydrated } from '@/shared/use-is-hydrated';

export default function ItemsPage() {
  const t = useTranslations('Items');
  const [name, setName] = useState('');
  const isHydrated = useIsHydrated();

  const itemsQuery = useItemsControllerFindAll();
  const createItem = useItemsControllerCreate({
    mutation: {
      onSuccess: () => {
        setName('');
        void itemsQuery.refetch();
      },
    },
  });

  const items = itemsQuery.data?.data ?? [];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    createItem.mutate({ data: { name } });
  }

  return (
    <div className="flex flex-1 flex-col items-center gap-6 bg-canvas px-16 py-32">
      <h1 className="text-3xl font-semibold text-ink">{t('title')}</h1>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor="item-name" className="sr-only">
          {t('namePlaceholder')}
        </label>
        <input
          id="item-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t('namePlaceholder')}
          className="rounded-card border border-border bg-field px-3 py-2 text-ink"
        />
        <button
          type="submit"
          // disabled pre-hydration: a native submit here reloads the page and discards the typed name
          disabled={!isHydrated}
          className="rounded-card bg-primary px-4 py-2 font-semibold text-ink transition-colors hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
        >
          {t('addButton')}
        </button>
      </form>

      <ul className="flex w-full max-w-md flex-col gap-2">
        {items.length === 0 && <li className="text-muted">{t('empty')}</li>}
        {items.map((item) => (
          <li key={item.id} className="rounded-card border border-border bg-surface px-3 py-2 text-ink">
            {item.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
