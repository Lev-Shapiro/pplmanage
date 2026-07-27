'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useEmployeesControllerFindAll } from '@/api/employees/employees';
import { useRouter } from '@/i18n/navigation';
import { Avatar } from '@/components/ui/avatar';
import { SearchInput } from '@/components/ui/search-input';

const SEARCH_DEBOUNCE_MS = 300;

export function SidebarSearch() {
  const t = useTranslations('Sidebar');
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedQuery(query.trim()), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [query]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
      const target = event.target as HTMLElement | null;
      const isTypingElsewhere =
        target !== inputRef.current &&
        (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable);
      if (isTypingElsewhere) return;
      event.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const employeesQuery = useEmployeesControllerFindAll(
    { search: debouncedQuery },
    { query: { enabled: debouncedQuery.length > 0 } },
  );
  const results = employeesQuery.data?.data ?? [];
  const showDropdown = !isDismissed && debouncedQuery.length > 0;

  function handleQueryChange(value: string) {
    setQuery(value);
    setIsDismissed(false);
  }

  function handleSelect() {
    setQuery('');
    setDebouncedQuery('');
    setIsDismissed(true);
    router.push('/people/directory');
  }

  return (
    <div
      ref={containerRef}
      onBlur={(event) => {
        if (containerRef.current?.contains(event.relatedTarget as Node)) return;
        setIsDismissed(true);
      }}
    >
      <SearchInput
        id="sidebar-search"
        label={t('searchLabel')}
        value={query}
        onChange={handleQueryChange}
        placeholder={t('searchPlaceholder')}
        kbdHint={t('searchKbdHint')}
        inputRef={inputRef}
        autoComplete="off"
        onKeyDown={(event) => {
          if (event.key === 'Escape') setIsDismissed(true);
        }}
      >
        {showDropdown && (
          <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-card border border-border bg-surface shadow-card">
            {results.length === 0 ? (
              <p className="px-3 py-2 text-[13px] text-muted">{t('searchNoResults')}</p>
            ) : (
              results.map((employee) => (
                <button
                  key={employee.id}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={handleSelect}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-ink hover:bg-canvas"
                >
                  <Avatar name={employee.fullName} src={employee.avatarUrl} size={24} />
                  <span className="flex flex-col">
                    <span className="font-medium">{employee.fullName}</span>
                    <span className="text-[12px] text-muted">{employee.jobTitle}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </SearchInput>
    </div>
  );
}
