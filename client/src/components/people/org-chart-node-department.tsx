'use client';

import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { DepartmentNodeDto } from '@/api/model';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/shared/cn';
import { DEPARTMENT_ACCENT_COLOR, DEPARTMENT_NODE_HEIGHT, DEPARTMENT_NODE_WIDTH } from './org-chart-dimensions';

export interface OrgChartDepartmentNodeProps {
  department: DepartmentNodeDto;
  x: number;
  y: number;
  directChildDepartments: number;
  deeperChildDepartments: number;
  highlighted: boolean;
}

export function OrgChartDepartmentNode({
  department,
  x,
  y,
  directChildDepartments,
  deeperChildDepartments,
  highlighted,
}: OrgChartDepartmentNodeProps) {
  const t = useTranslations('OrgChart');

  return (
    <div
      data-node-id={department.id}
      className={cn(
        'absolute flex flex-col gap-1.5 overflow-hidden rounded-card border bg-surface px-3 pb-3 pt-4 shadow-card',
        highlighted ? 'border-link ring-2 ring-link' : 'border-border',
      )}
      style={{ left: x, top: y, width: DEPARTMENT_NODE_WIDTH, height: DEPARTMENT_NODE_HEIGHT }}
    >
      <div className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: DEPARTMENT_ACCENT_COLOR }} />
      <span className="flex items-center gap-1 text-sm font-semibold text-ink">
        {department.name}
        <ChevronRight size={14} aria-hidden="true" className="text-muted" />
      </span>
      <p className="text-[12px] text-link">
        {t('headcount', { count: department.directHeadcount, descendants: department.descendantHeadcount })}
      </p>
      <p className="truncate text-[12px] text-muted">{department.headName ?? '—'}</p>
      <Badge tone="orange" className="w-fit">
        {t('childDepartmentsCount', { direct: directChildDepartments, deeper: deeperChildDepartments })}
      </Badge>
    </div>
  );
}
