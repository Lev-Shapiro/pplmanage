import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  PeopleFieldTab,
  PeopleFieldType,
  Prisma,
} from '../generated/prisma/client';
import { PrismaService } from '../shared/database/prisma.service';
import {
  CreatePeopleFieldDto,
  UpdatePeopleFieldDto,
} from './dto/mutate-field.dto';
import {
  CreatePeopleFieldGroupDto,
  UpdatePeopleFieldGroupDto,
} from './dto/mutate-group.dto';
import {
  PeopleDataTabDto,
  PeopleFieldDto,
  PeopleFieldGroupDto,
  SummaryChipDto,
} from './dto/people-data-tab.dto';

interface PeopleFieldRow {
  id: string;
  name: string;
  type: PeopleFieldType;
  description: string | null;
  options: string[];
  isSystem: boolean;
  isRequired: boolean;
  isEnabled: boolean;
  order: number;
}

interface PeopleFieldGroupRow {
  id: string;
  slug: string;
  name: string;
  order: number;
  isSystem: boolean;
  supportsHistory: boolean;
  fields: PeopleFieldRow[];
}

const GROUP_INCLUDE = {
  fields: { orderBy: { order: 'asc' as const } },
};

function toPeopleFieldDto(field: PeopleFieldRow): PeopleFieldDto {
  return {
    id: field.id,
    name: field.name,
    type: field.type,
    description: field.description,
    options: field.options,
    isSystem: field.isSystem,
    isRequired: field.isRequired,
    isEnabled: field.isEnabled,
    order: field.order,
  };
}

function toPeopleFieldGroupDto(
  group: PeopleFieldGroupRow,
): PeopleFieldGroupDto {
  return {
    id: group.id,
    slug: group.slug,
    name: group.name,
    order: group.order,
    isSystem: group.isSystem,
    supportsHistory: group.supportsHistory,
    fields: group.fields.map(toPeopleFieldDto),
  };
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-+|-+$)/g, '');
}

@Injectable()
export class PeopleDataService {
  constructor(private readonly prisma: PrismaService) {}

  async findTab(tab: PeopleFieldTab): Promise<PeopleDataTabDto> {
    const [groups, totalFields, summary] = await Promise.all([
      this.prisma.peopleFieldGroup.findMany({
        where: { tab },
        orderBy: { order: 'asc' },
        include: { fields: { orderBy: { order: 'asc' } } },
      }),
      this.prisma.peopleField.count(),
      this.summary(),
    ]);

    return {
      groups: groups.map(toPeopleFieldGroupDto),
      summary,
      totalFields,
      totalTables: 0,
    };
  }

  async createGroup(
    dto: CreatePeopleFieldGroupDto,
  ): Promise<PeopleFieldGroupDto> {
    const { _max } = await this.prisma.peopleFieldGroup.aggregate({
      where: { tab: dto.tab },
      _max: { order: true },
    });

    const created = await this.prisma.peopleFieldGroup.create({
      data: {
        tab: dto.tab,
        slug: slugify(dto.name),
        name: dto.name,
        order: (_max.order ?? -1) + 1,
        isSystem: false,
        supportsHistory: false,
      },
      include: GROUP_INCLUDE,
    });

    return toPeopleFieldGroupDto(created);
  }

  async updateGroup(
    id: string,
    dto: UpdatePeopleFieldGroupDto,
  ): Promise<PeopleFieldGroupDto> {
    const group = await this.prisma.peopleFieldGroup.findUnique({
      where: { id },
    });
    if (!group) {
      throw new NotFoundException(`Group ${id} not found`);
    }
    if (group.isSystem && dto.name !== undefined) {
      throw new ForbiddenException('System groups cannot be renamed');
    }

    const data: Prisma.PeopleFieldGroupUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.order !== undefined) data.order = dto.order;

    const updated = await this.prisma.peopleFieldGroup.update({
      where: { id },
      data,
      include: GROUP_INCLUDE,
    });

    return toPeopleFieldGroupDto(updated);
  }

  async deleteGroup(id: string): Promise<void> {
    const group = await this.prisma.peopleFieldGroup.findUnique({
      where: { id },
    });
    if (!group) {
      throw new NotFoundException(`Group ${id} not found`);
    }
    if (group.isSystem) {
      throw new ForbiddenException('System groups cannot be deleted');
    }

    await this.prisma.peopleFieldGroup.delete({ where: { id } });
  }

  async createField(dto: CreatePeopleFieldDto): Promise<PeopleFieldDto> {
    const { _max } = await this.prisma.peopleField.aggregate({
      where: { groupId: dto.groupId },
      _max: { order: true },
    });

    const created = await this.prisma.peopleField.create({
      data: {
        groupId: dto.groupId,
        name: dto.name,
        type: dto.type,
        description: dto.description ?? null,
        options: dto.options ?? [],
        isRequired: dto.isRequired ?? false,
        isSystem: false,
        isEnabled: true,
        order: (_max.order ?? -1) + 1,
      },
    });

    return toPeopleFieldDto(created);
  }

  async updateField(
    id: string,
    dto: UpdatePeopleFieldDto,
  ): Promise<PeopleFieldDto> {
    const field = await this.prisma.peopleField.findUnique({ where: { id } });
    if (!field) {
      throw new NotFoundException(`Field ${id} not found`);
    }

    if (field.isSystem) {
      const attemptsRestrictedChange =
        dto.name !== undefined ||
        dto.type !== undefined ||
        dto.description !== undefined ||
        dto.options !== undefined;
      if (attemptsRestrictedChange) {
        throw new ForbiddenException(
          'System fields can only toggle isEnabled or reorder',
        );
      }
    }

    const data: Prisma.PeopleFieldUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.type !== undefined) data.type = dto.type;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.options !== undefined) data.options = dto.options;
    if (dto.isRequired !== undefined) data.isRequired = dto.isRequired;
    if (dto.isEnabled !== undefined) data.isEnabled = dto.isEnabled;
    if (dto.order !== undefined) data.order = dto.order;

    const updated = await this.prisma.peopleField.update({
      where: { id },
      data,
    });

    return toPeopleFieldDto(updated);
  }

  async deleteField(id: string): Promise<void> {
    const field = await this.prisma.peopleField.findUnique({ where: { id } });
    if (!field) {
      throw new NotFoundException(`Field ${id} not found`);
    }
    if (field.isSystem) {
      throw new ForbiddenException('System fields cannot be deleted');
    }

    await this.prisma.peopleField.delete({ where: { id } });
  }

  async updateSummary(fieldIds: string[]): Promise<SummaryChipDto[]> {
    const rows = fieldIds.map((fieldId, order) => ({ fieldId, order }));

    await this.prisma.$transaction([
      this.prisma.profileSummaryField.deleteMany({}),
      this.prisma.profileSummaryField.createMany({ data: rows }),
    ]);

    return this.summary();
  }

  private async summary(): Promise<SummaryChipDto[]> {
    const rows = await this.prisma.profileSummaryField.findMany({
      orderBy: { order: 'asc' },
      include: { field: true },
    });

    return rows.map((row) => ({
      fieldId: row.fieldId,
      name: row.field.name,
      order: row.order,
    }));
  }
}
