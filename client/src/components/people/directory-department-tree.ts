import type { DepartmentOptionDto } from '@/api/model';

export interface DepartmentTreeNode extends DepartmentOptionDto {
  children: DepartmentTreeNode[];
}

export function buildDepartmentTree(departments: DepartmentOptionDto[]): DepartmentTreeNode[] {
  const nodesById = new Map<string, DepartmentTreeNode>(
    departments.map((department) => [department.id, { ...department, children: [] }]),
  );

  const roots: DepartmentTreeNode[] = [];

  for (const department of departments) {
    const node = nodesById.get(department.id);
    if (!node) continue;

    const parent = department.parentId ? nodesById.get(department.parentId) : undefined;
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}
