'use client';

import { useState } from 'react';
import { Monitor, MoreHorizontal, Shield } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { RoleListItemDtoType, type RoleListItemDto } from '@/api/model';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Popover } from '@/components/ui/popover';

export interface RolesTableProps {
  roles: RoleListItemDto[];
  onDelete: (role: RoleListItemDto) => void;
}

export function RolesTable({ roles, onDelete }: RolesTableProps) {
  const t = useTranslations('Settings.roles');

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted">
            <th scope="col" className="px-4 py-3 font-semibold">
              {t('columnName')}
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              {t('columnType')}
            </th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">
              {t('columnEmployees')}
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              {t('columnDescription')}
            </th>
            <th scope="col" className="w-10 px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {roles.map((role) => (
            <RoleRow key={role.id} role={role} onDelete={() => onDelete(role)} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface RoleRowProps {
  role: RoleListItemDto;
  onDelete: () => void;
}

function RoleRow({ role, onDelete }: RoleRowProps) {
  const t = useTranslations('Settings.roles');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isSystem = role.type === RoleListItemDtoType.SYSTEM;

  return (
    <tr className="border-b border-border last:border-b-0">
      <td className="px-4 py-3">
        <Link href={`/settings/roles/${role.id}`} prefetch={false} className="text-ink hover:text-link">
          {role.name}
        </Link>
      </td>
      <td className="px-4 py-3">
        <span className="inline-flex items-center gap-1.5 text-muted">
          {isSystem ? (
            <Monitor size={14} aria-hidden="true" />
          ) : (
            <Shield size={14} aria-hidden="true" />
          )}
          {isSystem ? t('typeSystem') : t('typeCustom')}
        </span>
      </td>
      <td className="px-4 py-3 text-right text-link">{role.memberCount}</td>
      <td className="px-4 py-3 text-muted">{role.description}</td>
      <td className="px-4 py-3">
        {!isSystem && (
          <Popover
            open={isMenuOpen}
            onOpenChange={setIsMenuOpen}
            trigger={
              <Button
                variant="ghost"
                size="icon"
                icon={MoreHorizontal}
                aria-label={`${t('moreActions')}: ${role.name}`}
                onClick={() => setIsMenuOpen((value) => !value)}
              />
            }
          >
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                onDelete();
              }}
              className="block w-full px-3 py-2 text-left text-sm text-ink hover:bg-canvas"
            >
              {t('deleteRole')}
            </button>
          </Popover>
        )}
      </td>
    </tr>
  );
}
