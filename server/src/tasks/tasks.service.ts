import { Injectable, NotFoundException } from '@nestjs/common';
import { CurrentEmployeeService } from '../me/current-employee.service';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../shared/database/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskCountsDto } from './dto/task-counts.dto';
import { TaskDetailDto } from './dto/task-detail.dto';
import { TaskDto } from './dto/task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { toTaskDetailDto, toTaskDto } from './task.mapper';

const TASK_INCLUDE = {
  assignee: { include: { position: true } },
  comments: true,
} as const;
const TASK_DETAIL_INCLUDE = {
  assignee: { include: { position: true } },
  completedBy: { include: { position: true } },
  associatedTo: { include: { position: true } },
  comments: true,
} as const;

type TaskFilter = 'todo' | 'created' | 'completed';
type TaskActivityKind = 'CREATED' | 'COMPLETED' | 'REOPENED' | 'COMMENTED';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly currentEmployeeService: CurrentEmployeeService,
  ) {}

  async list(
    employeeId: string,
    filter: TaskFilter,
    search?: string,
  ): Promise<TaskDto[]> {
    const employee =
      await this.currentEmployeeService.findCurrentOrThrow(employeeId);
    const where = this.buildWhere(filter, employee.id, search);
    const orderBy = this.buildOrderBy(filter);

    const tasks = await this.prisma.task.findMany({
      where,
      orderBy,
      include: TASK_INCLUDE,
    });

    return tasks.map(toTaskDto);
  }

  async counts(employeeId: string): Promise<TaskCountsDto> {
    const employee =
      await this.currentEmployeeService.findCurrentOrThrow(employeeId);
    const todo = await this.prisma.task.count({
      where: { assigneeId: employee.id, completedAt: null },
    });

    return { todo };
  }

  async complete(employeeId: string, id: string): Promise<TaskDto> {
    const employee =
      await this.currentEmployeeService.findCurrentOrThrow(employeeId);
    const task = await this.prisma.task.update({
      where: { id },
      data: { completedAt: new Date(), completedById: employee.id },
      include: TASK_INCLUDE,
    });
    await this.prisma.taskActivity.create({
      data: { taskId: id, kind: 'COMPLETED', actorId: employee.id },
    });

    return toTaskDto(task);
  }

  async incomplete(employeeId: string, id: string): Promise<TaskDto> {
    const employee =
      await this.currentEmployeeService.findCurrentOrThrow(employeeId);
    const task = await this.prisma.task.update({
      where: { id },
      data: { completedAt: null, completedById: null },
      include: TASK_INCLUDE,
    });
    await this.prisma.taskActivity.create({
      data: { taskId: id, kind: 'REOPENED', actorId: employee.id },
    });

    return toTaskDto(task);
  }

  async create(employeeId: string, dto: CreateTaskDto): Promise<TaskDto[]> {
    const employee =
      await this.currentEmployeeService.findCurrentOrThrow(employeeId);
    const startsOn = this.toUtcDate(dto.startsOn);
    const dueOn = dto.dueOn ? this.toUtcDate(dto.dueOn) : null;

    const created: TaskDto[] = [];
    for (const assigneeId of dto.assigneeIds) {
      const task = await this.prisma.task.create({
        data: {
          title: dto.title,
          descriptionHtml: dto.descriptionHtml ?? null,
          startsOn,
          dueOn,
          assigneeId,
          creatorId: employee.id,
        },
        include: TASK_INCLUDE,
      });
      await this.prisma.taskActivity.create({
        data: { taskId: task.id, kind: 'CREATED', actorId: employee.id },
      });
      created.push(toTaskDto(task));
    }

    return created;
  }

  async getById(id: string, kind?: TaskActivityKind): Promise<TaskDetailDto> {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: TASK_DETAIL_INCLUDE,
    });
    if (!task) {
      throw new NotFoundException(`Task ${id} not found`);
    }

    const activity = await this.prisma.taskActivity.findMany({
      where: { taskId: id, kind },
      orderBy: { createdAt: 'desc' },
      include: { actor: { include: { position: true } }, comment: true },
    });

    return toTaskDetailDto(task, activity);
  }

  async addComment(
    employeeId: string,
    id: string,
    body: string,
  ): Promise<TaskDetailDto> {
    const employee =
      await this.currentEmployeeService.findCurrentOrThrow(employeeId);
    const comment = await this.prisma.taskComment.create({
      data: { taskId: id, authorId: employee.id, body },
    });
    await this.prisma.taskActivity.create({
      data: {
        taskId: id,
        kind: 'COMMENTED',
        actorId: employee.id,
        commentId: comment.id,
      },
    });

    return await this.getById(id);
  }

  async update(id: string, dto: UpdateTaskDto): Promise<TaskDto> {
    const startsOn = this.toUtcDate(dto.startsOn);
    const dueOn = dto.dueOn ? this.toUtcDate(dto.dueOn) : null;
    const task = await this.prisma.task.update({
      where: { id },
      data: {
        title: dto.title,
        startsOn,
        dueOn,
        descriptionHtml: dto.descriptionHtml ?? null,
        assigneeId: dto.assigneeIds[0],
      },
      include: TASK_INCLUDE,
    });

    return toTaskDto(task);
  }

  async remove(id: string): Promise<void> {
    await this.prisma.task.delete({ where: { id } });
  }

  private buildWhere(
    filter: TaskFilter,
    employeeId: string,
    search?: string,
  ): Prisma.TaskWhereInput {
    const base = this.buildFilterWhere(filter, employeeId);

    if (search && search.trim().length > 0) {
      base.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { descriptionHtml: { contains: search, mode: 'insensitive' } },
      ];
    }

    return base;
  }

  private buildFilterWhere(
    filter: TaskFilter,
    employeeId: string,
  ): Prisma.TaskWhereInput {
    switch (filter) {
      case 'created':
        return { creatorId: employeeId, assigneeId: { not: employeeId } };
      case 'completed':
        return { assigneeId: employeeId, completedAt: { not: null } };
      case 'todo':
      default:
        return { assigneeId: employeeId, completedAt: null };
    }
  }

  private buildOrderBy(
    filter: TaskFilter,
  ):
    | Prisma.TaskOrderByWithRelationInput
    | Prisma.TaskOrderByWithRelationInput[] {
    switch (filter) {
      case 'created':
        return { createdAt: 'desc' };
      case 'completed':
        return { completedAt: 'desc' };
      case 'todo':
      default:
        return [{ dueOn: { sort: 'asc', nulls: 'last' } }, { startsOn: 'asc' }];
    }
  }

  private toUtcDate(value: string): Date {
    return new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  }
}
