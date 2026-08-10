'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { DirectoryItemDto, PeopleControllerDirectoryDirection, PeopleControllerDirectorySort } from '@/api/model';
import { Link } from '@/i18n/navigation';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/shared/cn';

export interface DirectoryTableProps {
  items: DirectoryItemDto[];
  sort: PeopleControllerDirectorySort;
  direction: PeopleControllerDirectoryDirection;
  onSort: (field: PeopleControllerDirectorySort) => void;
}

interface Column {
  field: PeopleControllerDirectorySort;
  labelKey: string;
  sticky?: boolean;
}

const COLUMNS: Column[] = [
  { field: 'fullName', labelKey: 'columnFullName', sticky: true },
  { field: 'position', labelKey: 'fieldPosition' },
  { field: 'department', labelKey: 'fieldDepartment' },
  { field: 'location', labelKey: 'fieldLocation' },
  { field: 'manager', labelKey: 'fieldManager' },
  { field: 'startsOn', labelKey: 'columnStartsOn' },
];

function formatStartsOn(iso: string) {
  const [year, month, day] = iso.split('-');
  return `${day}.${month}.${year}`;
}

export function DirectoryTable({ items, sort, direction, onSort }: DirectoryTableProps) {
  const t = useTranslations('Directory');

  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-left text-[13px]">
        <thead className="bg-header">
          <tr>
            {COLUMNS.map((column) => {
              const isActive = sort === column.field;
              return (
                <th
                  key={column.field}
                  scope="col"
                  className={cn('px-3 py-2 font-semibold text-ink', column.sticky && 'sticky left-0 z-10 bg-header')}
                >
                  <button
                    type="button"
                    onClick={() => onSort(column.field)}
                    className="inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    {t(column.labelKey)}
                    {isActive &&
                      (direction === 'asc' ? (
                        <ArrowUp size={12} aria-hidden="true" />
                      ) : (
                        <ArrowDown size={12} aria-hidden="true" />
                      ))}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-t border-border">
              <td className="sticky left-0 z-10 bg-surface px-3 py-2">
                <Link href={`/people/${item.id}`} className="flex items-center gap-2">
                  <Avatar name={item.fullName} src={item.avatarUrl} size={28} />
                  <span className="font-medium text-ink hover:text-link">{item.fullName}</span>
                </Link>
              </td>
              <td className="px-3 py-2 text-ink">{item.position ?? '—'}</td>
              <td className="px-3 py-2 text-ink">{item.department ?? '—'}</td>
              <td className="px-3 py-2 text-ink">{item.location ?? '—'}</td>
              <td className="px-3 py-2 text-ink">
                {item.manager ? (
                  <div className="flex items-center gap-2">
                    <Avatar name={item.manager.fullName} size={24} />
                    <span>{item.manager.fullName}</span>
                  </div>
                ) : (
                  '—'
                )}
              </td>
              <td className="whitespace-nowrap px-3 py-2 text-ink">{formatStartsOn(item.startsOn)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
