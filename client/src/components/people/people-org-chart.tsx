'use client';

import { useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { usePeopleControllerOrgChart } from '@/api/people/people';
import { CANVAS_MARGIN, NODE_HORIZONTAL_GAP, NODE_VERTICAL_GAP, PEOPLE_NODE_HEIGHT, PEOPLE_NODE_WIDTH } from './org-chart-dimensions';
import { exportOrgChartToPng } from './org-chart-export';
import {
  buildElbowConnectors,
  computeDescendantCounts,
  findForestRoots,
  layoutOrgForest,
  pruneCollapsedSubtrees,
  toPeopleTreeNodes,
} from './org-chart-layout';
import { OrgChartCanvas, type OrgChartCanvasHandle } from './org-chart-canvas';
import { OrgChartConnectors } from './org-chart-connectors';
import { OrgChartPersonNode } from './org-chart-node-person';
import { OrgChartToolbar } from './org-chart-toolbar';
import { useOrgChartViewSettings } from './use-org-chart-view-settings';

export function PeopleOrgChart() {
  const t = useTranslations('OrgChart');
  const query = usePeopleControllerOrgChart();
  const employees = useMemo(() => query.data?.data ?? [], [query.data]);

  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const canvasRef = useRef<OrgChartCanvasHandle>(null);
  const { settings, toggle } = useOrgChartViewSettings();

  const treeNodes = useMemo(() => toPeopleTreeNodes(employees), [employees]);
  const descendantCounts = useMemo(() => computeDescendantCounts(treeNodes), [treeNodes]);
  const visibleNodes = useMemo(() => pruneCollapsedSubtrees(treeNodes, collapsedIds), [treeNodes, collapsedIds]);
  const layout = useMemo(
    () =>
      layoutOrgForest(visibleNodes, {
        nodeWidth: PEOPLE_NODE_WIDTH,
        nodeHeight: PEOPLE_NODE_HEIGHT,
        horizontalGap: NODE_HORIZONTAL_GAP,
        verticalGap: NODE_VERTICAL_GAP,
        margin: CANVAS_MARGIN,
      }),
    [visibleNodes],
  );
  const connectors = useMemo(
    () => buildElbowConnectors(layout.nodes, PEOPLE_NODE_WIDTH, PEOPLE_NODE_HEIGHT),
    [layout.nodes],
  );
  const initialFocus = useMemo(() => {
    const root = findForestRoots(layout.nodes)[0];
    if (!root) return undefined;
    return { worldX: root.x + PEOPLE_NODE_WIDTH / 2, worldY: root.y, scale: 1 };
  }, [layout.nodes]);

  function toggleCollapse(id: string) {
    setCollapsedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function focusNode(id: string) {
    const node = layout.nodes.find((candidate) => candidate.id === id);
    if (!node) return;
    setHighlightedId(id);
    canvasRef.current?.centerOnPoint(node.x + PEOPLE_NODE_WIDTH / 2, node.y + PEOPLE_NODE_HEIGHT / 2);
  }

  function handleSearch(value: string) {
    setSearch(value);
    const query = value.trim().toLowerCase();
    if (!query) {
      setHighlightedId(null);
      return;
    }
    const match = layout.nodes.find((node) => node.data.name.toLowerCase().includes(query));
    if (match) focusNode(match.id);
  }

  function handleFindMe() {
    const currentUser = treeNodes.find((node) => node.data.isCurrentUser);
    if (currentUser) focusNode(currentUser.id);
  }

  function handleExport() {
    exportOrgChartToPng({
      width: layout.width,
      height: layout.height,
      fileName: 'org-chart-people.png',
      connectorPaths: connectors.map((connector) => connector.points),
      cards: layout.nodes.map((node) => ({
        x: node.x,
        y: node.y,
        width: PEOPLE_NODE_WIDTH,
        height: PEOPLE_NODE_HEIGHT,
        lines: [
          { text: node.data.name, weight: 'bold' as const },
          { text: node.data.position ?? '', weight: 'normal' as const },
        ],
      })),
    });
  }

  return (
    <div className="flex h-[70vh] min-h-[520px] flex-col gap-3">
      <OrgChartToolbar
        search={search}
        onSearchChange={handleSearch}
        onFindMe={handleFindMe}
        onExport={handleExport}
        settings={settings}
        onToggleSetting={toggle}
      />
      <div className="relative flex-1">
        <OrgChartCanvas
          ref={canvasRef}
          contentWidth={layout.width}
          contentHeight={layout.height}
          initialFocus={initialFocus}
        >
          {settings.showConnectors && (
            <OrgChartConnectors connectors={connectors} width={layout.width} height={layout.height} />
          )}
          {layout.nodes.map((node) => {
            const descendantCount = descendantCounts.get(node.id) ?? 0;
            return (
              <OrgChartPersonNode
                key={node.id}
                employee={node.data}
                x={node.x}
                y={node.y}
                descendantCount={descendantCount}
                collapsed={collapsedIds.has(node.id)}
                onToggleCollapse={descendantCount > 0 ? () => toggleCollapse(node.id) : null}
                highlighted={highlightedId === node.id}
                showAvatar={settings.showAvatars}
                showPosition={settings.showPositions}
                collapseLabel={t('collapseNode', { name: node.data.name, count: descendantCount })}
                expandLabel={t('expandNode', { name: node.data.name, count: descendantCount })}
              />
            );
          })}
        </OrgChartCanvas>
      </div>
    </div>
  );
}
