'use client';

import { useMemo, useState } from 'react';
import { Building2, ChevronLeft, ChevronRight, ListFilter } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { FilterOptionsDto } from '@/api/model';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Popover } from '@/components/ui/popover';
import { SearchInput } from '@/components/ui/search-input';
import { buildDepartmentTree, type DepartmentTreeNode } from './directory-department-tree';
import {
  ADD_FILTER_FIELDS,
  EMPTY_VALUE,
  FIELD_LABEL_KEYS,
  NOT_EMPTY_VALUE,
  optionsForField,
  type AddFilterFieldKey,
  type DirectoryFilterState,
  type FilterFieldKey,
} from './directory-filters';

export interface DirectoryAddFilterProps {
  options: FilterOptionsDto | undefined;
  filters: DirectoryFilterState;
  onToggleValue: (field: FilterFieldKey, value: string) => void;
}

function toOptionId(field: string, value: string) {
  return `directory-filter-${field}-${value.toLowerCase().replace(/\s+/g, '-')}`;
}

interface FilterOptionRowProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}

function FilterOptionRow({ id, label, checked, onChange }: FilterOptionRowProps) {
  return (
    <div className="flex items-center gap-2 rounded-[4px] px-2 py-1.5 hover:bg-canvas">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 shrink-0 rounded border-border"
      />
      <label htmlFor={id} className="cursor-pointer text-sm text-ink">
        {label}
      </label>
    </div>
  );
}

interface DepartmentTreeListProps {
  field: string;
  nodes: DepartmentTreeNode[];
  depth: number;
  selected: string[];
  onToggle: (value: string) => void;
}

function DepartmentTreeList({ field, nodes, depth, selected, onToggle }: DepartmentTreeListProps) {
  return (
    <>
      {nodes.map((node) => (
        <div key={node.id} style={{ paddingLeft: depth * 16 }}>
          <FilterOptionRow
            id={toOptionId(field, node.id)}
            label={node.name}
            checked={selected.includes(node.name)}
            onChange={() => onToggle(node.name)}
          />
          {node.children.length > 0 && (
            <DepartmentTreeList
              field={field}
              nodes={node.children}
              depth={depth + 1}
              selected={selected}
              onToggle={onToggle}
            />
          )}
        </div>
      ))}
    </>
  );
}

export function DirectoryAddFilter({ options, filters, onToggleValue }: DirectoryAddFilterProps) {
  const t = useTranslations('Directory');
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeField, setActiveField] = useState<AddFilterFieldKey | null>(null);

  const departmentTree = useMemo(() => buildDepartmentTree(options?.departments ?? []), [options]);

  const visibleFields = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return ADD_FILTER_FIELDS;
    return ADD_FILTER_FIELDS.filter((field) => t(FIELD_LABEL_KEYS[field]).toLowerCase().includes(query));
  }, [search, t]);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setActiveField(null);
      setSearch('');
    }
  }

  function renderSubmenu(field: AddFilterFieldKey) {
    if (field === 'departmentLevel') {
      return <EmptyState icon={Building2} title={t('noOptions')} />;
    }

    const emptyRows = (
      <>
        <div className="my-1 border-t border-border" />
        <FilterOptionRow
          id={toOptionId(field, EMPTY_VALUE)}
          label={t('emptyValue')}
          checked={filters[field].includes(EMPTY_VALUE)}
          onChange={() => onToggleValue(field, EMPTY_VALUE)}
        />
        <FilterOptionRow
          id={toOptionId(field, NOT_EMPTY_VALUE)}
          label={t('notEmptyValue')}
          checked={filters[field].includes(NOT_EMPTY_VALUE)}
          onChange={() => onToggleValue(field, NOT_EMPTY_VALUE)}
        />
      </>
    );

    if (field === 'department') {
      return (
        <div className="flex flex-col">
          <DepartmentTreeList
            field={field}
            nodes={departmentTree}
            depth={0}
            selected={filters.department}
            onToggle={(value) => onToggleValue('department', value)}
          />
          {emptyRows}
        </div>
      );
    }

    return (
      <div className="flex flex-col">
        {optionsForField(field, options).map((value) => (
          <FilterOptionRow
            key={value}
            id={toOptionId(field, value)}
            label={value}
            checked={filters[field].includes(value)}
            onChange={() => onToggleValue(field, value)}
          />
        ))}
        {emptyRows}
      </div>
    );
  }

  return (
    <Popover
      open={open}
      onOpenChange={handleOpenChange}
      trigger={
        <Button variant="secondary" icon={ListFilter} onClick={() => handleOpenChange(!open)}>
          {t('addFilter')}
        </Button>
      }
    >
      {activeField ? (
        <div className="flex w-64 flex-col">
          <div className="flex items-center gap-1 border-b border-border px-2 py-2">
            <Button
              variant="ghost"
              size="icon"
              icon={ChevronLeft}
              aria-label={t('backToFields')}
              onClick={() => setActiveField(null)}
            />
            <span className="text-sm font-semibold text-ink">{t(FIELD_LABEL_KEYS[activeField])}</span>
          </div>
          <div className="max-h-72 overflow-y-auto p-2">{renderSubmenu(activeField)}</div>
        </div>
      ) : (
        <div className="flex w-64 flex-col">
          <div className="p-2">
            <SearchInput
              id="directory-filter-search"
              label={t('filterSearchLabel')}
              value={search}
              onChange={setSearch}
              placeholder={t('filterSearchPlaceholder')}
            />
          </div>
          <ul className="max-h-72 overflow-y-auto py-1">
            {visibleFields.map((field) => (
              <li key={field}>
                <button
                  type="button"
                  onClick={() => setActiveField(field)}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-ink hover:bg-canvas"
                >
                  <span>{t(FIELD_LABEL_KEYS[field])}</span>
                  <ChevronRight size={14} aria-hidden="true" className="text-muted" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Popover>
  );
}
