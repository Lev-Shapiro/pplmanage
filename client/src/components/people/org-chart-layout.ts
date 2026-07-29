import type { DepartmentNodeDto, OrgChartNodeDto } from '@/api/model';

export interface OrgTreeNode<T> {
  id: string;
  parentId: string | null;
  data: T;
}

export interface LaidOutNode<T> extends OrgTreeNode<T> {
  x: number;
  y: number;
}

export interface OrgChartLayoutResult<T> {
  nodes: LaidOutNode<T>[];
  width: number;
  height: number;
}

export interface OrgChartLayoutOptions {
  nodeWidth: number;
  nodeHeight: number;
  horizontalGap: number;
  verticalGap: number;
  margin: number;
}

export interface OrgChartPoint {
  x: number;
  y: number;
}

export interface OrgChartConnector {
  id: string;
  path: string;
  points: OrgChartPoint[];
}

export interface DepartmentChildCounts {
  direct: number;
  deeper: number;
}

function groupChildrenByParent<T>(nodes: OrgTreeNode<T>[]): Map<string, OrgTreeNode<T>[]> {
  const idSet = new Set(nodes.map((node) => node.id));
  const childrenByParent = new Map<string, OrgTreeNode<T>[]>();

  for (const node of nodes) {
    if (node.parentId === null || !idSet.has(node.parentId)) continue;
    const siblings = childrenByParent.get(node.parentId);
    if (siblings) {
      siblings.push(node);
    } else {
      childrenByParent.set(node.parentId, [node]);
    }
  }

  return childrenByParent;
}

function isRoot(node: { parentId: string | null }, idSet: Set<string>): boolean {
  return node.parentId === null || !idSet.has(node.parentId);
}

export function findForestRoots<T extends OrgTreeNode<unknown>>(nodes: T[]): T[] {
  const idSet = new Set(nodes.map((node) => node.id));
  return nodes.filter((node) => isRoot(node, idSet));
}

export function toPeopleTreeNodes(employees: OrgChartNodeDto[]): OrgTreeNode<OrgChartNodeDto>[] {
  return employees.map((employee) => ({ id: employee.id, parentId: employee.pid, data: employee }));
}

export function toDepartmentTreeNodes(departments: DepartmentNodeDto[]): OrgTreeNode<DepartmentNodeDto>[] {
  return departments.map((department) => ({ id: department.id, parentId: department.parentId, data: department }));
}

export function pruneCollapsedSubtrees<T>(
  nodes: OrgTreeNode<T>[],
  collapsedIds: ReadonlySet<string>,
): OrgTreeNode<T>[] {
  const childrenByParent = groupChildrenByParent(nodes);
  const roots = findForestRoots(nodes);
  const visible: OrgTreeNode<T>[] = [];

  function visit(node: OrgTreeNode<T>) {
    visible.push(node);
    if (collapsedIds.has(node.id)) return;
    for (const child of childrenByParent.get(node.id) ?? []) {
      visit(child);
    }
  }

  roots.forEach(visit);
  return visible;
}

export function computeDescendantCounts<T>(nodes: OrgTreeNode<T>[]): Map<string, number> {
  const childrenByParent = groupChildrenByParent(nodes);
  const counts = new Map<string, number>();

  function count(id: string): number {
    const cached = counts.get(id);
    if (cached !== undefined) return cached;
    const children = childrenByParent.get(id) ?? [];
    const total = children.reduce((sum, child) => sum + 1 + count(child.id), 0);
    counts.set(id, total);
    return total;
  }

  for (const node of nodes) count(node.id);
  return counts;
}

export function computeDepartmentChildCounts(
  departments: OrgTreeNode<DepartmentNodeDto>[],
): Map<string, DepartmentChildCounts> {
  const childrenByParent = groupChildrenByParent(departments);
  const descendantCounts = computeDescendantCounts(departments);
  const result = new Map<string, DepartmentChildCounts>();

  for (const department of departments) {
    const direct = (childrenByParent.get(department.id) ?? []).length;
    const total = descendantCounts.get(department.id) ?? 0;
    result.set(department.id, { direct, deeper: total - direct });
  }

  return result;
}

export function layoutOrgForest<T>(nodes: OrgTreeNode<T>[], options: OrgChartLayoutOptions): OrgChartLayoutResult<T> {
  if (nodes.length === 0) {
    return { nodes: [], width: 0, height: 0 };
  }

  const { nodeWidth, nodeHeight, horizontalGap, verticalGap, margin } = options;
  const childrenByParent = groupChildrenByParent(nodes);
  const roots = findForestRoots(nodes);
  const positions = new Map<string, OrgChartPoint>();
  let cursor = 0;

  function place(node: OrgTreeNode<T>, depth: number) {
    const children = childrenByParent.get(node.id) ?? [];
    if (children.length === 0) {
      positions.set(node.id, { x: cursor, y: depth * (nodeHeight + verticalGap) });
      cursor += nodeWidth + horizontalGap;
      return;
    }

    children.forEach((child) => place(child, depth + 1));
    const firstX = positions.get(children[0].id)?.x ?? cursor;
    const lastX = positions.get(children[children.length - 1].id)?.x ?? firstX;
    positions.set(node.id, { x: (firstX + lastX) / 2, y: depth * (nodeHeight + verticalGap) });
  }

  roots.forEach((root) => place(root, 0));

  const laidOut: LaidOutNode<T>[] = nodes.map((node) => {
    const position = positions.get(node.id) ?? { x: 0, y: 0 };
    return { ...node, x: position.x + margin, y: position.y + margin };
  });

  const maxX = laidOut.reduce((max, node) => Math.max(max, node.x + nodeWidth), 0);
  const maxY = laidOut.reduce((max, node) => Math.max(max, node.y + nodeHeight), 0);

  return {
    nodes: laidOut,
    width: maxX + margin,
    height: maxY + margin,
  };
}

export function buildElbowConnectors<T>(
  nodes: LaidOutNode<T>[],
  nodeWidth: number,
  nodeHeight: number,
): OrgChartConnector[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const connectors: OrgChartConnector[] = [];

  for (const node of nodes) {
    if (node.parentId === null) continue;
    const parent = byId.get(node.parentId);
    if (!parent) continue;

    const startX = parent.x + nodeWidth / 2;
    const startY = parent.y + nodeHeight;
    const endX = node.x + nodeWidth / 2;
    const endY = node.y;
    const midY = (startY + endY) / 2;

    connectors.push({
      id: node.id,
      path: `M ${startX} ${startY} V ${midY} H ${endX} V ${endY}`,
      points: [
        { x: startX, y: startY },
        { x: startX, y: midY },
        { x: endX, y: midY },
        { x: endX, y: endY },
      ],
    });
  }

  return connectors;
}
