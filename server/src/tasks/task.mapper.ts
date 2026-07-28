import { toEmployeeDto } from '../employees/employee.mapper';
import { TaskActivityDto } from './dto/task-activity.dto';
import { TaskDetailDto } from './dto/task-detail.dto';
import { TaskDto } from './dto/task.dto';

type TaskActivityKind = 'CREATED' | 'COMPLETED' | 'REOPENED' | 'COMMENTED';

interface TaskEmployeeRow {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  position?: { name: string } | null;
}

interface TaskCommentRow {
  id: string;
}

interface TaskRow {
  id: string;
  title: string;
  descriptionHtml?: string | null;
  type?: 'TASK' | 'WORKFLOW';
  startsOn: Date;
  dueOn?: Date | null;
  completedAt?: Date | null;
  assignee: TaskEmployeeRow;
  comments?: TaskCommentRow[];
  completedBy?: TaskEmployeeRow | null;
  associatedTo?: TaskEmployeeRow | null;
}

interface TaskActivityRow {
  id: string;
  kind: TaskActivityKind;
  actor: TaskEmployeeRow | null;
  comment: { id: string; body: string } | null;
  createdAt: Date;
}

const HTML_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
};

function toDescriptionText(html: string | null | undefined): string | null {
  if (!html) return null;

  const withoutTags = html.replace(/<[^>]*>/g, ' ');
  const decoded = withoutTags.replace(
    /&amp;|&lt;|&gt;|&quot;|&#39;|&nbsp;/g,
    (match) => HTML_ENTITIES[match],
  );
  const collapsed = decoded.replace(/\s+/g, ' ').trim();

  return collapsed.length > 0 ? collapsed : null;
}

function formatUtcDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toTaskDto(task: TaskRow): TaskDto {
  return {
    id: task.id,
    title: task.title,
    descriptionText: toDescriptionText(task.descriptionHtml),
    type: task.type ?? 'TASK',
    startsOn: formatUtcDate(task.startsOn),
    dueOn: task.dueOn ? formatUtcDate(task.dueOn) : null,
    commentCount: task.comments?.length ?? 0,
    completedAt: task.completedAt ? task.completedAt.toISOString() : null,
    assignee: toEmployeeDto(task.assignee),
  };
}

function toTaskActivityDto(activity: TaskActivityRow): TaskActivityDto {
  return {
    id: activity.id,
    kind: activity.kind,
    actor: activity.actor ? toEmployeeDto(activity.actor) : null,
    commentBodyHtml: activity.comment ? activity.comment.body : null,
    createdAt: activity.createdAt.toISOString(),
  };
}

export function toTaskDetailDto(
  task: TaskRow,
  activity: TaskActivityRow[],
): TaskDetailDto {
  return {
    ...toTaskDto(task),
    descriptionHtml: task.descriptionHtml ?? null,
    completedBy: task.completedBy ? toEmployeeDto(task.completedBy) : null,
    associatedTo: task.associatedTo ? toEmployeeDto(task.associatedTo) : null,
    activity: activity.map(toTaskActivityDto),
  };
}
