import { DepartmentNodeDto } from './dto/department-node.dto';
import { DirectoryItemDto } from './dto/directory-item.dto';
import { OrgChartNodeDto } from './dto/org-chart-node.dto';
import { TeamCardDto } from './dto/team-card.dto';

interface DirectoryEmployeeRow {
  id: string;
  fullName: string;
  email: string | null;
  avatarUrl: string | null;
  hireDate: Date;
  position: { name: string } | null;
  department: { name: string } | null;
  location: { name: string } | null;
  manager: { id: string; fullName: string } | null;
}

export function toDirectoryItemDto(
  employee: DirectoryEmployeeRow,
): DirectoryItemDto {
  return {
    id: employee.id,
    fullName: employee.fullName,
    position: employee.position?.name ?? null,
    department: employee.department?.name ?? null,
    location: employee.location?.name ?? null,
    manager: employee.manager
      ? { id: employee.manager.id, fullName: employee.manager.fullName }
      : null,
    startsOn: employee.hireDate.toISOString().slice(0, 10),
    email: employee.email,
    avatarUrl: employee.avatarUrl,
  };
}

interface TeamRow {
  id: string;
  name: string;
  lead: {
    id: string;
    fullName: string;
    position: { name: string } | null;
  } | null;
  members: {
    employee: {
      id: string;
      fullName: string;
      position: { name: string } | null;
      avatarUrl: string | null;
    };
  }[];
}

export function toTeamCardDto(team: TeamRow): TeamCardDto {
  return {
    id: team.id,
    name: team.name,
    lead: team.lead
      ? {
          id: team.lead.id,
          fullName: team.lead.fullName,
          position: team.lead.position?.name ?? null,
        }
      : null,
    memberCount: team.members.length,
    members: team.members.map(({ employee }) => ({
      id: employee.id,
      fullName: employee.fullName,
      position: employee.position?.name ?? null,
      avatarUrl: employee.avatarUrl,
    })),
  };
}

interface OrgChartEmployeeRow {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  managerId: string | null;
  isCurrentUser?: boolean | null;
  position: { name: string } | null;
}

export function toOrgChartNodeDto(
  employee: OrgChartEmployeeRow,
): OrgChartNodeDto {
  return {
    id: employee.id,
    pid: employee.managerId || null,
    name: employee.fullName,
    position: employee.position?.name ?? null,
    avatarUrl: employee.avatarUrl,
    isCurrentUser: Boolean(employee.isCurrentUser),
  };
}

interface DepartmentChartRow {
  id: string;
  parentId: string | null;
  name: string;
  headName: string | null;
  directHeadcount: number;
  head: { fullName: string } | null;
}

export function toDepartmentNodeDto(
  department: DepartmentChartRow,
  descendantHeadcount: number,
): DepartmentNodeDto {
  return {
    id: department.id,
    parentId: department.parentId,
    name: department.name,
    headName: department.head?.fullName ?? department.headName ?? null,
    directHeadcount: department.directHeadcount,
    descendantHeadcount,
  };
}
