import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../shared/database/prisma.service';
import { CurrentEmployeeService } from '../me/current-employee.service';
import { TasksService } from './tasks.service';

type TaskActivityKind = 'CREATED' | 'COMPLETED' | 'REOPENED' | 'COMMENTED';

interface TaskEmployeeRow {
  id: string;
  fullName: string;
  jobTitle: string;
  avatarUrl: string | null;
}

interface TaskCommentRow {
  id: string;
  taskId: string;
  authorId: string;
  body: string;
  createdAt: Date;
}

interface TaskActivityRow {
  id: string;
  taskId: string;
  kind: TaskActivityKind;
  actorId: string | null;
  actor: TaskEmployeeRow | null;
  commentId: string | null;
  comment: { id: string; body: string } | null;
  createdAt: Date;
}

interface TaskRow {
  id: string;
  title: string;
  descriptionHtml: string | null;
  type: 'TASK' | 'WORKFLOW';
  startsOn: Date;
  dueOn: Date | null;
  assigneeId: string;
  assignee: TaskEmployeeRow;
  creatorId: string;
  completedAt: Date | null;
  completedById: string | null;
  completedBy: TaskEmployeeRow | null;
  associatedToId: string | null;
  associatedTo: TaskEmployeeRow | null;
  comments: TaskCommentRow[];
}

function sortByCreatedAt(rows: TaskActivityRow[], orderBy: unknown) {
  if (!orderBy) return rows;

  const spec = (Array.isArray(orderBy) ? orderBy[0] : orderBy) as Record<
    string,
    unknown
  >;
  const direction = spec.createdAt === 'asc' ? 'asc' : 'desc';

  return [...rows].sort((a, b) => {
    const diff = a.createdAt.getTime() - b.createdAt.getTime();
    return direction === 'desc' ? -diff : diff;
  });
}

function makeActivityFindManyMock(rows: TaskActivityRow[]) {
  return jest.fn(
    (args: {
      where?: { taskId?: string; kind?: TaskActivityKind };
      orderBy?: unknown;
    }) => {
      const where = args?.where;
      const filtered = rows.filter((row) => {
        if (where?.taskId && row.taskId !== where.taskId) return false;
        if (where?.kind && row.kind !== where.kind) return false;
        return true;
      });

      return Promise.resolve(sortByCreatedAt(filtered, args?.orderBy));
    },
  );
}

describe('TasksService - detail', () => {
  let service: TasksService;
  let prisma: {
    task: Record<string, jest.Mock>;
    taskActivity: Record<string, jest.Mock>;
    taskComment: Record<string, jest.Mock>;
  };
  let currentEmployeeService: { findCurrentOrThrow: jest.Mock };

  const currentEmployee: TaskEmployeeRow = {
    id: 'employee-1',
    fullName: 'Lev Shapiro',
    jobTitle: 'Software Engineer',
    avatarUrl: null,
  };
  const sofia: TaskEmployeeRow = {
    id: 'employee-sofia',
    fullName: 'Sofia Rossi',
    jobTitle: 'Project Manager',
    avatarUrl: null,
  };

  beforeEach(async () => {
    prisma = {
      task: {
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      taskActivity: {
        findMany: jest.fn(),
        create: jest.fn(),
      },
      taskComment: {
        create: jest.fn(),
      },
    };
    currentEmployeeService = {
      findCurrentOrThrow: jest.fn().mockResolvedValue(currentEmployee),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: PrismaService, useValue: prisma },
        { provide: CurrentEmployeeService, useValue: currentEmployeeService },
      ],
    }).compile();

    service = module.get(TasksService);
  });

  describe('getById', () => {
    const taskId = 'task-detail-1';
    const taskRow: TaskRow = {
      id: taskId,
      title: 'Renew NDA with Acme Corp',
      descriptionHtml:
        '<p>Countersign the renewed agreement. See the <a href="https://example.com/nda">NDA</a>.</p>',
      type: 'WORKFLOW',
      startsOn: new Date('2026-07-01'),
      dueOn: new Date('2026-07-10'),
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: new Date('2026-07-27T13:03:00.000Z'),
      completedById: currentEmployee.id,
      completedBy: currentEmployee,
      associatedToId: sofia.id,
      associatedTo: sofia,
      comments: [],
    };

    it('returns the full detail shape: task fields, full descriptionHtml, assignee, completedBy, associatedTo and activity', async () => {
      const completedActivity: TaskActivityRow = {
        id: 'activity-completed',
        taskId,
        kind: 'COMPLETED',
        actorId: currentEmployee.id,
        actor: currentEmployee,
        commentId: null,
        comment: null,
        createdAt: new Date('2026-07-27T13:03:00.000Z'),
      };

      prisma.task.findUnique.mockResolvedValue(taskRow);
      prisma.taskActivity.findMany.mockImplementation(
        makeActivityFindManyMock([completedActivity]),
      );

      const result = await service.getById(taskId);

      expect(result.id).toBe(taskId);
      expect(result.title).toBe(taskRow.title);
      expect(result.descriptionHtml).toBe(taskRow.descriptionHtml);
      expect(result.descriptionHtml).toContain('<a href=');
      expect(result.assignee.id).toBe(currentEmployee.id);
      expect(result.completedBy?.id).toBe(currentEmployee.id);
      expect(result.associatedTo?.id).toBe(sofia.id);
      expect(result.activity).toHaveLength(1);
      expect(result.activity[0]).toMatchObject({
        id: completedActivity.id,
        kind: 'COMPLETED',
        commentBodyHtml: null,
      });
      expect(result.activity[0].actor?.id).toBe(currentEmployee.id);
    });

    it('throws NotFoundException for an unknown id', async () => {
      prisma.task.findUnique.mockResolvedValue(null);

      await expect(service.getById('missing-task')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('orders activity newest first', async () => {
      const oldest: TaskActivityRow = {
        id: 'activity-oldest',
        taskId,
        kind: 'CREATED',
        actorId: null,
        actor: null,
        commentId: null,
        comment: null,
        createdAt: new Date('2026-07-01T09:00:00.000Z'),
      };
      const middle: TaskActivityRow = {
        id: 'activity-middle',
        taskId,
        kind: 'COMMENTED',
        actorId: sofia.id,
        actor: sofia,
        commentId: 'comment-1',
        comment: { id: 'comment-1', body: 'Countersigned copy is filed.' },
        createdAt: new Date('2026-07-05T09:00:00.000Z'),
      };
      const newest: TaskActivityRow = {
        id: 'activity-newest',
        taskId,
        kind: 'COMPLETED',
        actorId: currentEmployee.id,
        actor: currentEmployee,
        commentId: null,
        comment: null,
        createdAt: new Date('2026-07-27T13:03:00.000Z'),
      };

      prisma.task.findUnique.mockResolvedValue(taskRow);
      prisma.taskActivity.findMany.mockImplementation(
        makeActivityFindManyMock([middle, newest, oldest]),
      );

      const result = await service.getById(taskId);

      expect(result.activity.map((activity) => activity.id)).toEqual([
        newest.id,
        middle.id,
        oldest.id,
      ]);
    });

    it('returns a null actor for an activity row with a null actorId instead of throwing', async () => {
      const systemCreated: TaskActivityRow = {
        id: 'activity-system-created',
        taskId,
        kind: 'CREATED',
        actorId: null,
        actor: null,
        commentId: null,
        comment: null,
        createdAt: new Date('2026-07-01T09:00:00.000Z'),
      };

      prisma.task.findUnique.mockResolvedValue(taskRow);
      prisma.taskActivity.findMany.mockImplementation(
        makeActivityFindManyMock([systemCreated]),
      );

      const result = await service.getById(taskId);

      expect(result.activity).toHaveLength(1);
      expect(result.activity[0].actor).toBeNull();
    });

    it('returns associatedTo when set on the row, and null when the row has no associatedTo', async () => {
      prisma.task.findUnique.mockResolvedValue(taskRow);
      prisma.taskActivity.findMany.mockImplementation(
        makeActivityFindManyMock([]),
      );

      const withAssociatedTo = await service.getById(taskId);

      expect(withAssociatedTo.associatedTo?.id).toBe(sofia.id);
      expect(withAssociatedTo.associatedTo?.fullName).toBe(sofia.fullName);

      prisma.task.findUnique.mockResolvedValue({
        ...taskRow,
        associatedToId: null,
        associatedTo: null,
      });

      const withoutAssociatedTo = await service.getById(taskId);

      expect(withoutAssociatedTo.associatedTo).toBeNull();
    });

    it('returns only comment activity when called with kind COMMENTED', async () => {
      const created: TaskActivityRow = {
        id: 'activity-created',
        taskId,
        kind: 'CREATED',
        actorId: null,
        actor: null,
        commentId: null,
        comment: null,
        createdAt: new Date('2026-07-01T09:00:00.000Z'),
      };
      const commented: TaskActivityRow = {
        id: 'activity-commented',
        taskId,
        kind: 'COMMENTED',
        actorId: sofia.id,
        actor: sofia,
        commentId: 'comment-1',
        comment: { id: 'comment-1', body: 'Countersigned copy is filed.' },
        createdAt: new Date('2026-07-05T09:00:00.000Z'),
      };
      const completed: TaskActivityRow = {
        id: 'activity-completed',
        taskId,
        kind: 'COMPLETED',
        actorId: currentEmployee.id,
        actor: currentEmployee,
        commentId: null,
        comment: null,
        createdAt: new Date('2026-07-27T13:03:00.000Z'),
      };

      prisma.task.findUnique.mockResolvedValue(taskRow);
      prisma.taskActivity.findMany.mockImplementation(
        makeActivityFindManyMock([created, commented, completed]),
      );

      const result = await service.getById(taskId, 'COMMENTED');

      expect(result.activity.map((activity) => activity.kind)).toEqual([
        'COMMENTED',
      ]);
    });
  });

  describe('complete / incomplete write activity', () => {
    const taskId = 'task-to-complete';
    const completedRow = {
      id: taskId,
      title: 'Ship release notes',
      descriptionHtml: '',
      startsOn: new Date('2026-07-20'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: new Date('2026-07-21'),
      completedById: currentEmployee.id,
      comments: [],
    };
    const reopenedRow = {
      ...completedRow,
      completedAt: null,
      completedById: null,
    };

    it('writes a COMPLETED activity row when completing a task', async () => {
      prisma.task.update.mockResolvedValue(completedRow);
      prisma.taskActivity.create.mockResolvedValue({ id: 'activity-x' });

      await service.complete(currentEmployee.id, taskId);

      expect(prisma.taskActivity.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            taskId,
            kind: 'COMPLETED',
          }) as Record<string, unknown>,
        }),
      );
    });

    it('writes a REOPENED activity row when reopening a task', async () => {
      prisma.task.update.mockResolvedValue(reopenedRow);
      prisma.taskActivity.create.mockResolvedValue({ id: 'activity-y' });

      await service.incomplete(currentEmployee.id, taskId);

      expect(prisma.taskActivity.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            taskId,
            kind: 'REOPENED',
          }) as Record<string, unknown>,
        }),
      );
    });
  });

  describe('addComment', () => {
    it('creates a TaskComment and a linked COMMENTED activity row, and increments the comment count', async () => {
      const taskId = 'task-with-comments';
      const existingComments: TaskCommentRow[] = [
        {
          id: 'comment-existing',
          taskId,
          authorId: sofia.id,
          body: 'Numbers look solid.',
          createdAt: new Date('2026-07-20T09:00:00.000Z'),
        },
      ];
      const taskRow: TaskRow = {
        id: taskId,
        title: 'Submit Q3 budget review',
        descriptionHtml: '<p>Walk finance through the Q3 numbers.</p>',
        type: 'TASK',
        startsOn: new Date('2026-07-24'),
        dueOn: new Date('2026-07-31'),
        assigneeId: currentEmployee.id,
        assignee: currentEmployee,
        creatorId: sofia.id,
        completedAt: null,
        completedById: null,
        completedBy: null,
        associatedToId: null,
        associatedTo: null,
        comments: existingComments,
      };

      prisma.task.findUnique.mockImplementation(() =>
        Promise.resolve({ ...taskRow, comments: existingComments }),
      );
      prisma.taskActivity.findMany.mockResolvedValue([]);
      prisma.taskComment.create.mockImplementation(
        (args: {
          data: { taskId: string; authorId: string; body: string };
        }) => {
          const created: TaskCommentRow = {
            id: 'comment-new',
            taskId: args.data.taskId,
            authorId: args.data.authorId,
            body: args.data.body,
            createdAt: new Date('2026-07-27T10:00:00.000Z'),
          };
          existingComments.push(created);
          return Promise.resolve(created);
        },
      );
      prisma.taskActivity.create.mockResolvedValue({
        id: 'activity-comment-new',
      });

      const result = await service.addComment(
        currentEmployee.id,
        taskId,
        'Looks good, approving.',
      );

      expect(prisma.taskComment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            taskId,
            authorId: currentEmployee.id,
            body: 'Looks good, approving.',
          }) as Record<string, unknown>,
        }),
      );
      expect(prisma.taskActivity.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            taskId,
            kind: 'COMMENTED',
            commentId: 'comment-new',
          }) as Record<string, unknown>,
        }),
      );
      expect(result.commentCount).toBe(2);
    });
  });

  describe('update', () => {
    it('edits the task fields', async () => {
      const taskId = 'task-to-edit';
      const updatedRow: TaskRow = {
        id: taskId,
        title: 'Updated title',
        descriptionHtml: '<p>Updated description</p>',
        type: 'TASK',
        startsOn: new Date('2026-08-01'),
        dueOn: new Date('2026-08-10'),
        assigneeId: sofia.id,
        assignee: sofia,
        creatorId: currentEmployee.id,
        completedAt: null,
        completedById: null,
        completedBy: null,
        associatedToId: null,
        associatedTo: null,
        comments: [],
      };

      prisma.task.update.mockResolvedValue(updatedRow);

      const result = await service.update(taskId, {
        title: 'Updated title',
        startsOn: '2026-08-01',
        dueOn: '2026-08-10',
        descriptionHtml: '<p>Updated description</p>',
        assigneeIds: [sofia.id],
      });

      expect(prisma.task.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: taskId },
          data: expect.objectContaining({
            title: 'Updated title',
          }) as Record<string, unknown>,
        }),
      );
      expect(result.title).toBe('Updated title');
    });
  });

  describe('remove', () => {
    it('deletes the task', async () => {
      const taskId = 'task-to-delete';
      prisma.task.delete.mockResolvedValue({ id: taskId });

      await service.remove(taskId);

      expect(prisma.task.delete).toHaveBeenCalledWith({
        where: { id: taskId },
      });
    });
  });
});
