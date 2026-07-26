'use client';

import { useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { useItemsControllerCreate, useItemsControllerFindAll } from '@/api/items/items';

export default function ItemsPage() {
  const t = useTranslations('Items');
  const [name, setName] = useState('');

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
    <main className="flex flex-1 flex-col items-center gap-6 bg-zinc-50 px-16 py-32 dark:bg-black">
      <h1 className="text-3xl font-semibold text-black dark:text-zinc-50">{t('title')}</h1>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor="item-name" className="sr-only">
          {t('namePlaceholder')}
        </label>
        <input
          id="item-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t('namePlaceholder')}
          className="rounded border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-black dark:text-zinc-50"
        />
        <button
          type="submit"
          className="rounded bg-foreground px-4 py-2 text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
        >
          {t('addButton')}
        </button>
      </form>

      <ul className="flex w-full max-w-md flex-col gap-2">
        {items.length === 0 && <li className="text-zinc-600 dark:text-zinc-400">{t('empty')}</li>}
        {items.map((item) => (
          <li
            key={item.id}
            className="rounded border border-zinc-200 px-3 py-2 dark:border-zinc-800 dark:text-zinc-50"
          >
            {item.name}
          </li>
        ))}
      </ul>
    </main>
  );
}
