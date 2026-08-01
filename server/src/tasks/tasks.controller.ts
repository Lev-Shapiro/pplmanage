import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { SessionUser } from '../auth/auth.service';
import { CurrentSession } from '../auth/current-session.decorator';
import { CreateTaskCommentDto } from './dto/create-task-comment.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskCountsDto } from './dto/task-counts.dto';
import { TaskDetailDto } from './dto/task-detail.dto';
import { TaskDto } from './dto/task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

type TaskFilter = 'todo' | 'created' | 'completed';
type TaskActivityKind = 'CREATED' | 'COMPLETED' | 'REOPENED' | 'COMMENTED';

const TASK_FILTERS: TaskFilter[] = ['todo', 'created', 'completed'];
const TASK_ACTIVITY_KINDS: TaskActivityKind[] = [
  'CREATED',
  'COMPLETED',
  'REOPENED',
  'COMMENTED',
];

@ApiTags('tasks')
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('counts')
  @ApiOkResponse({ type: TaskCountsDto })
  counts(@CurrentSession() session: SessionUser) {
    return this.tasksService.counts(session.employeeId);
  }

  @Get()
  @ApiQuery({ name: 'filter', type: String, required: false })
  @ApiQuery({ name: 'search', type: String, required: false })
  @ApiOkResponse({ type: TaskDto, isArray: true })
  list(
    @CurrentSession() session: SessionUser,
    @Query('filter') filter?: string,
    @Query('search') search?: string,
  ) {
    const resolvedFilter = TASK_FILTERS.includes(filter as TaskFilter)
      ? (filter as TaskFilter)
      : 'todo';

    return this.tasksService.list(session.employeeId, resolvedFilter, search);
  }

  @Post()
  @ApiBody({ type: CreateTaskDto })
  @ApiCreatedResponse({ type: TaskDto, isArray: true })
  create(@CurrentSession() session: SessionUser, @Body() dto: CreateTaskDto) {
    return this.tasksService.create(session.employeeId, dto);
  }

  @Post(':id/complete')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse({ type: TaskDto })
  complete(@CurrentSession() session: SessionUser, @Param('id') id: string) {
    return this.tasksService.complete(session.employeeId, id);
  }

  @Post(':id/incomplete')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse({ type: TaskDto })
  incomplete(@CurrentSession() session: SessionUser, @Param('id') id: string) {
    return this.tasksService.incomplete(session.employeeId, id);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: String })
  @ApiQuery({ name: 'kind', type: String, required: false })
  @ApiOkResponse({ type: TaskDetailDto })
  getById(@Param('id') id: string, @Query('kind') kind?: string) {
    const resolvedKind = TASK_ACTIVITY_KINDS.includes(kind as TaskActivityKind)
      ? (kind as TaskActivityKind)
      : undefined;

    return this.tasksService.getById(id, resolvedKind);
  }

  @Post(':id/comments')
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: CreateTaskCommentDto })
  @ApiCreatedResponse({ type: TaskDetailDto })
  addComment(
    @CurrentSession() session: SessionUser,
    @Param('id') id: string,
    @Body() dto: CreateTaskCommentDto,
  ) {
    return this.tasksService.addComment(session.employeeId, id, dto.body);
  }

  @Patch(':id')
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UpdateTaskDto })
  @ApiOkResponse({ type: TaskDto })
  update(@Param('id') id: string, @Body() dto: UpdateTaskDto) {
    return this.tasksService.update(id, dto);
  }

  @Delete(':id')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse()
  remove(@Param('id') id: string) {
    return this.tasksService.remove(id);
  }
}
