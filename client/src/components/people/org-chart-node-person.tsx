'use client';

import { ChevronDown, ChevronRight } from 'lucide-react';
import type { OrgChartNodeDto } from '@/api/model';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/shared/cn';
import { PEOPLE_NODE_HEIGHT, PEOPLE_NODE_WIDTH } from './org-chart-dimensions';

export interface OrgChartPersonNodeProps {
  employee: OrgChartNodeDto;
  x: number;
  y: number;
  descendantCount: number;
  collapsed: boolean;
  onToggleCollapse: (() => void) | null;
  highlighted: boolean;
  showAvatar: boolean;
  showPosition: boolean;
  collapseLabel: string;
  expandLabel: string;
}

export function OrgChartPersonNode({
  employee,
  x,
  y,
  descendantCount,
  collapsed,
  onToggleCollapse,
  highlighted,
  showAvatar,
  showPosition,
  collapseLabel,
  expandLabel,
}: OrgChartPersonNodeProps) {
  return (
    <div
      data-node-id={employee.id}
      className={cn(
        'absolute flex flex-col items-center gap-1 rounded-card border bg-surface px-3 pb-3 pt-8 text-center shadow-card',
        highlighted ? 'border-link ring-2 ring-link' : 'border-border',
      )}
      style={{ left: x, top: y, width: PEOPLE_NODE_WIDTH, height: PEOPLE_NODE_HEIGHT }}
    >
      {showAvatar && (
        <Avatar name={employee.name} src={employee.avatarUrl} size={48} className="absolute -top-6 ring-4 ring-surface" />
      )}
      <p className="text-sm font-semibold text-ink">{employee.name}</p>
      {showPosition && <p className="text-[12px] text-muted">{employee.position ?? '—'}</p>}
      {onToggleCollapse && (
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? expandLabel : collapseLabel}
          className="absolute -bottom-3 flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-semibold text-muted shadow-card"
        >
          {collapsed ? <ChevronRight size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />}
          {descendantCount}
        </button>
      )}
    </div>
  );
}
