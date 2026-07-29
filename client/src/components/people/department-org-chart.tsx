'use client';

import { useMemo, useRef, useState } from 'react';
import { usePeopleControllerDepartmentChart } from '@/api/people/people';
import {
  CANVAS_MARGIN,
  DEPARTMENT_ACCENT_COLOR,
  DEPARTMENT_NODE_HEIGHT,
  DEPARTMENT_NODE_WIDTH,
  NODE_HORIZONTAL_GAP,
  NODE_VERTICAL_GAP,
} from './org-chart-dimensions';
import { exportOrgChartToPng } from './org-chart-export';
import { buildElbowConnectors, computeDepartmentChildCounts, layoutOrgForest, toDepartmentTreeNodes } from './org-chart-layout';
import { OrgChartCanvas, type OrgChartCanvasHandle } from './org-chart-canvas';
import { OrgChartConnectors } from './org-chart-connectors';
import { OrgChartDepartmentNode } from './org-chart-node-department';
import { OrgChartToolbar } from './org-chart-toolbar';
import { useOrgChartViewSettings } from './use-org-chart-view-settings';

export function DepartmentOrgChart() {
  const query = usePeopleControllerDepartmentChart();
  const departments = useMemo(() => query.data?.data ?? [], [query.data]);

  const [search, setSearch] = useState('');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const canvasRef = useRef<OrgChartCanvasHandle>(null);
  const { settings, toggle } = useOrgChartViewSettings();

  const treeNodes = useMemo(() => toDepartmentTreeNodes(departments), [departments]);
  const childCounts = useMemo(() => computeDepartmentChildCounts(treeNodes), [treeNodes]);
  const layout = useMemo(
    () =>
      layoutOrgForest(treeNodes, {
        nodeWidth: DEPARTMENT_NODE_WIDTH,
        nodeHeight: DEPARTMENT_NODE_HEIGHT,
        horizontalGap: NODE_HORIZONTAL_GAP,
        verticalGap: NODE_VERTICAL_GAP,
        margin: CANVAS_MARGIN,
      }),
    [treeNodes],
  );
  const connectors = useMemo(
    () => buildElbowConnectors(layout.nodes, DEPARTMENT_NODE_WIDTH, DEPARTMENT_NODE_HEIGHT),
    [layout.nodes],
  );

  function focusNode(id: string) {
    const node = layout.nodes.find((candidate) => candidate.id === id);
    if (!node) return;
    setHighlightedId(id);
    canvasRef.current?.centerOnPoint(node.x + DEPARTMENT_NODE_WIDTH / 2, node.y + DEPARTMENT_NODE_HEIGHT / 2);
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

  function handleExport() {
    exportOrgChartToPng({
      width: layout.width,
      height: layout.height,
      fileName: 'org-chart-departments.png',
      connectorPaths: connectors.map((connector) => connector.points),
      cards: layout.nodes.map((node) => ({
        x: node.x,
        y: node.y,
        width: DEPARTMENT_NODE_WIDTH,
        height: DEPARTMENT_NODE_HEIGHT,
        accentColor: DEPARTMENT_ACCENT_COLOR,
        lines: [
          { text: node.data.name, weight: 'bold' as const },
          { text: node.data.headName ?? '', weight: 'normal' as const },
        ],
      })),
    });
  }

  return (
    <div className="flex h-[70vh] min-h-[520px] flex-col gap-3">
      <OrgChartToolbar
        search={search}
        onSearchChange={handleSearch}
        onExport={handleExport}
        settings={settings}
        onToggleSetting={toggle}
      />
      <div className="relative flex-1">
        <OrgChartCanvas ref={canvasRef} contentWidth={layout.width} contentHeight={layout.height}>
          {settings.showConnectors && (
            <OrgChartConnectors connectors={connectors} width={layout.width} height={layout.height} />
          )}
          {layout.nodes.map((node) => {
            const counts = childCounts.get(node.id) ?? { direct: 0, deeper: 0 };
            return (
              <OrgChartDepartmentNode
                key={node.id}
                department={node.data}
                x={node.x}
                y={node.y}
                directChildDepartments={counts.direct}
                deeperChildDepartments={counts.deeper}
                highlighted={highlightedId === node.id}
              />
            );
          })}
        </OrgChartCanvas>
      </div>
    </div>
  );
}
