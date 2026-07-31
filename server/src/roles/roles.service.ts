import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RoleType } from '../generated/prisma/client';
import { PrismaService } from '../shared/database/prisma.service';
import { CreateRoleDto } from './dto/create-role.dto';
import {
  EmployeePermissionSectionDto,
  PermissionCatalogDto,
  PermissionCatalogItemDto,
  PermissionCatalogSectionDto,
} from './dto/permission-catalog.dto';
import { RoleDetailDto, RolePermissionValueDto } from './dto/role-detail.dto';
import { RoleListItemDto } from './dto/role-list-item.dto';
import { SavePermissionsDto } from './dto/save-permissions.dto';
import {
  allPermissionKeys,
  childKeysOf,
  COMPANY_PERMISSION_CATALOG,
  EMPLOYEE_PERMISSION_SECTIONS,
  PermissionCatalogItem,
} from './permission-catalog';
import { slugifyRoleName } from './role-slug';

interface RoleRow {
  id: string;
  name: string;
  description: string | null;
  type: RoleType;
  _count: { members: number };
}

interface UpdateRoleInput {
  name?: string;
  description?: string | null;
  order?: number;
}

function toRoleListItemDto(role: RoleRow): RoleListItemDto {
  return {
    id: role.id,
    name: role.name,
    description: role.description,
    type: role.type,
    memberCount: role._count.members,
  };
}

function toCatalogItemDto(
  item: PermissionCatalogItem,
): PermissionCatalogItemDto {
  return {
    key: item.key,
    kind: item.kind,
    children: item.children?.map(toCatalogItemDto),
    options: item.kind === 'multiSelect' ? [] : undefined,
  };
}

function applyParentGating(
  permissions: RolePermissionValueDto[],
): RolePermissionValueDto[] {
  const forcedOffKeys = new Set<string>();
  for (const permission of permissions) {
    if (permission.enabled === false) {
      for (const childKey of childKeysOf(permission.key)) {
        forcedOffKeys.add(childKey);
      }
    }
  }

  return permissions.map((permission) =>
    forcedOffKeys.has(permission.key)
      ? { ...permission, enabled: false }
      : permission,
  );
}

const ROLE_MEMBER_COUNT_INCLUDE = {
  _count: { select: { members: true } },
};

function isSlugTarget(target: unknown): boolean {
  if (typeof target === 'string') {
    return target === 'slug';
  }
  if (Array.isArray(target)) {
    return target.includes('slug');
  }
  return false;
}

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<RoleListItemDto[]> {
    const roles = await this.prisma.role.findMany({
      orderBy: [{ type: 'asc' }, { order: 'asc' }],
      include: ROLE_MEMBER_COUNT_INCLUDE,
    });

    return roles.map(toRoleListItemDto);
  }

  getCatalog(): PermissionCatalogDto {
    const company: PermissionCatalogSectionDto[] =
      COMPANY_PERMISSION_CATALOG.map((section) => ({
        key: section.key,
        groups: section.groups.map((group) => ({
          key: group.key,
          hasHeading: group.hasHeading,
          items: group.items.map(toCatalogItemDto),
        })),
      }));

    const employee: EmployeePermissionSectionDto[] =
      EMPLOYEE_PERMISSION_SECTIONS.map((section) => ({
        key: section.key,
        tab: section.tab,
        items: section.items.map(toCatalogItemDto),
      }));

    return { company, employee };
  }

  async findOne(id: string): Promise<RoleDetailDto> {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: { permissions: true, fieldPermissions: true },
    });
    if (!role) {
      throw new NotFoundException(`Role ${id} not found`);
    }

    return {
      id: role.id,
      name: role.name,
      description: role.description,
      type: role.type,
      permissions: role.permissions.map((permission) => ({
        key: permission.key,
        enabled: permission.enabled,
        access: permission.access,
        values: permission.values,
      })),
      fieldPermissions: role.fieldPermissions.map((fieldPermission) => ({
        fieldId: fieldPermission.fieldId,
        access: fieldPermission.access,
      })),
    };
  }

  async create(dto: CreateRoleDto): Promise<RoleListItemDto> {
    const { _max } = await this.prisma.role.aggregate({
      where: { type: 'CUSTOM' },
      _max: { order: true },
    });

    try {
      const created = await this.prisma.role.create({
        data: {
          name: dto.name,
          slug: slugifyRoleName(dto.name),
          description: dto.description ?? null,
          type: 'CUSTOM',
          order: (_max.order ?? -1) + 1,
        },
        include: ROLE_MEMBER_COUNT_INCLUDE,
      });

      return toRoleListItemDto(created);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002' &&
        isSlugTarget(error.meta?.target)
      ) {
        throw new ConflictException(
          `A role named "${dto.name}" already exists`,
        );
      }
      throw error;
    }
  }

  async savePermissions(roleId: string, dto: SavePermissionsDto) {
    const validKeys = new Set(allPermissionKeys());
    for (const permission of dto.permissions) {
      if (!validKeys.has(permission.key)) {
        throw new BadRequestException(
          `Unknown permission key: ${permission.key}`,
        );
      }
    }

    const permissionRows = applyParentGating(dto.permissions);

    await this.prisma.$transaction([
      this.prisma.rolePermission.deleteMany({ where: { roleId } }),
      this.prisma.rolePermission.createMany({
        data: permissionRows.map((permission) => ({
          roleId,
          key: permission.key,
          enabled: permission.enabled,
          access: permission.access,
          values: permission.values,
        })),
      }),
      this.prisma.roleFieldPermission.deleteMany({ where: { roleId } }),
      this.prisma.roleFieldPermission.createMany({
        data: dto.fieldPermissions.map((fieldPermission) => ({
          roleId,
          fieldId: fieldPermission.fieldId,
          access: fieldPermission.access,
        })),
      }),
    ]);
  }

  async remove(id: string): Promise<void> {
    const role = await this.requireRole(id);
    if (role.type === 'SYSTEM') {
      throw new ForbiddenException('System roles cannot be deleted');
    }

    await this.prisma.role.delete({ where: { id } });
  }

  async update(id: string, dto: UpdateRoleInput): Promise<void> {
    const role = await this.requireRole(id);
    if (role.type === 'SYSTEM') {
      throw new ForbiddenException('System roles cannot be renamed');
    }

    await this.prisma.role.update({ where: { id }, data: dto });
  }

  private async requireRole(id: string) {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) {
      throw new NotFoundException(`Role ${id} not found`);
    }
    return role;
  }
}
