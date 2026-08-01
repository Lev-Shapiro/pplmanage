import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../shared/database/prisma.service';
import { CurrentEmployeeService } from '../me/current-employee.service';
import { TasksService } from './tasks.service';

type TaskRow = Record<string, unknown> & {
  id: string;
  dueOn: Date | null;
  startsOn: Date;
  completedAt: Date | null;
};

function matchesWhere(
  task: TaskRow,
  where: Record<string, unknown> | undefined,
): boolean {
  if (!where) return true;

  return Object.entries(where).every(([key, condition]) => {
    if (key === 'OR') {
      const branches = condition as Record<string, unknown>[];
      return branches.some((branch) => matchesWhere(task, branch));
    }

    const value = task[key];

    if (condition === null) return value === null;

    if (condition && typeof condition === 'object') {
      const operators = condition as Record<string, unknown>;
      if ('not' in operators) {
        return operators.not === null
          ? value !== null
          : value !== operators.not;
      }
      if ('contains' in operators) {
        const needle = String(operators.contains).toLowerCase();
        const stringValue = typeof value === 'string' ? value : '';
        const haystack = stringValue.toLowerCase();
        return operators.mode === 'insensitive'
          ? haystack.includes(needle)
          : stringValue.includes(String(operators.contains));
      }
      if ('equals' in operators) return value === operators.equals;
      return true;
    }

    return value === condition;
  });
}

function applyOrderBy(tasks: TaskRow[], orderBy: unknown): TaskRow[] {
  if (!orderBy) return tasks;
  const specs = (Array.isArray(orderBy) ? orderBy : [orderBy]) as Record<
    string,
    unknown
  >[];

  return [...tasks].sort((a, b) => {
    for (const spec of specs) {
      for (const [field, direction] of Object.entries(spec)) {
        const dir =
          typeof direction === 'string'
            ? direction
            : (direction as { sort: string }).sort;
        const av = a[field] as Date | null;
        const bv = b[field] as Date | null;

        if (av === null || bv === null) {
          if (av === null && bv === null) continue;
          return av === null ? 1 : -1;
        }

        const diff = av.getTime() - bv.getTime();
        if (diff !== 0) return dir === 'desc' ? -diff : diff;
      }
    }
    return 0;
  });
}

function makeFindManyMock(tasks: TaskRow[]) {
  return jest.fn(
    (args: { where?: Record<string, unknown>; orderBy?: unknown }) =>
      Promise.resolve(
        applyOrderBy(
          tasks.filter((task) => matchesWhere(task, args?.where)),
          args?.orderBy,
        ),
      ),
  );
}

describe('TasksService', () => {
  let service: TasksService;
  let prisma: {
    task: Record<string, jest.Mock>;
    taskActivity: Record<string, jest.Mock>;
    taskComment: Record<string, jest.Mock>;
  };
  let currentEmployeeService: { findCurrentOrThrow: jest.Mock };

  const currentEmployee = {
    id: 'employee-1',
    fullName: 'Lev Shapiro',
    jobTitle: 'Software Engineer',
    avatarUrl: null,
  };
  const sofia = {
    id: 'employee-sofia',
    fullName: 'Sofia Rossi',
    jobTitle: 'Project Manager',
    avatarUrl: null,
  };
  const daniel = {
    id: 'employee-daniel',
    fullName: 'Daniel Weber',
    jobTitle: 'Backend Engineer',
    avatarUrl: null,
  };

  beforeEach(async () => {
    prisma = {
      task: {
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      taskActivity: {
        create: jest.fn(),
        findMany: jest.fn(),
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

  describe('list - todo filter', () => {
    const myOpenTask: TaskRow = {
      id: 'task-my-open',
      title: 'Submit expense report',
      descriptionHtml: 'Upload receipts for July travel',
      startsOn: new Date('2026-07-20'),
      dueOn: new Date('2026-07-31'),
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const othersOpenTask: TaskRow = {
      id: 'task-others-open',
      title: 'Prepare onboarding docs',
      descriptionHtml: 'For the new hire',
      startsOn: new Date('2026-07-20'),
      dueOn: null,
      assigneeId: sofia.id,
      assignee: sofia,
      creatorId: currentEmployee.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const myCompletedTask: TaskRow = {
      id: 'task-my-completed',
      title: 'Renew NDA',
      descriptionHtml: 'Already done',
      startsOn: new Date('2026-07-01'),
      dueOn: new Date('2026-07-10'),
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: new Date('2026-07-11'),
      completedById: currentEmployee.id,
      comments: [],
    };

    beforeEach(() => {
      prisma.task.findMany.mockImplementation(
        makeFindManyMock([myOpenTask, othersOpenTask, myCompletedTask]),
      );
    });

    it('returns only tasks assigned to the current employee that are not completed', async () => {
      const result = await service.list(currentEmployee.id, 'todo');

      expect(result.map((task) => task.id)).toEqual([myOpenTask.id]);
    });
  });

  describe('list - created filter', () => {
    const createdForSofia: TaskRow = {
      id: 'task-created-for-sofia',
      title: 'Prepare handover notes',
      descriptionHtml: 'For Sofia',
      startsOn: new Date('2026-07-20'),
      dueOn: null,
      assigneeId: sofia.id,
      assignee: sofia,
      creatorId: currentEmployee.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const selfCreatedAndAssigned: TaskRow = {
      id: 'task-self-created-and-assigned',
      title: 'Follow up on invoice',
      descriptionHtml: 'Self reminder',
      startsOn: new Date('2026-07-20'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: currentEmployee.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const createdByDanielForMe: TaskRow = {
      id: 'task-created-by-daniel',
      title: 'Review the PR',
      descriptionHtml: 'Please review',
      startsOn: new Date('2026-07-20'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: daniel.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };

    beforeEach(() => {
      prisma.task.findMany.mockImplementation(
        makeFindManyMock([
          createdForSofia,
          selfCreatedAndAssigned,
          createdByDanielForMe,
        ]),
      );
    });

    it('returns only tasks the current employee created for someone else, excluding self-assigned ones', async () => {
      const result = await service.list(currentEmployee.id, 'created');

      expect(result.map((task) => task.id)).toEqual([createdForSofia.id]);
      expect(result.some((task) => task.id === selfCreatedAndAssigned.id)).toBe(
        false,
      );
    });
  });

  describe('list - completed filter', () => {
    const completedOld: TaskRow = {
      id: 'task-completed-old',
      title: 'Old completed task',
      descriptionHtml: '',
      startsOn: new Date('2026-06-01'),
      dueOn: new Date('2026-06-05'),
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: new Date('2026-07-01T10:00:00.000Z'),
      completedById: currentEmployee.id,
      comments: [],
    };
    const completedNew: TaskRow = {
      id: 'task-completed-new',
      title: 'New completed task',
      descriptionHtml: '',
      startsOn: new Date('2026-07-10'),
      dueOn: new Date('2026-07-15'),
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: new Date('2026-07-20T10:00:00.000Z'),
      completedById: currentEmployee.id,
      comments: [],
    };
    const stillOpen: TaskRow = {
      id: 'task-still-open',
      title: 'Still open task',
      descriptionHtml: '',
      startsOn: new Date('2026-07-10'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };

    beforeEach(() => {
      prisma.task.findMany.mockImplementation(
        makeFindManyMock([completedOld, completedNew, stillOpen]),
      );
    });

    it('returns completed tasks assigned to the current employee, newest completion first', async () => {
      const result = await service.list(currentEmployee.id, 'completed');

      expect(result.map((task) => task.id)).toEqual([
        completedNew.id,
        completedOld.id,
      ]);
    });
  });

  describe('search', () => {
    const matchesTitle: TaskRow = {
      id: 'task-matches-title',
      title: 'Renew NDA with Acme',
      descriptionHtml: 'Legal paperwork',
      startsOn: new Date('2026-07-20'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const matchesDescription: TaskRow = {
      id: 'task-matches-description',
      title: 'Quarterly review',
      descriptionHtml: 'Prepare the ACME case study',
      startsOn: new Date('2026-07-20'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const noMatch: TaskRow = {
      id: 'task-no-match',
      title: 'Buy a new badge',
      descriptionHtml: 'Order replacement access badge',
      startsOn: new Date('2026-07-20'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const matchesTitleButCompleted: TaskRow = {
      id: 'task-matches-title-completed',
      title: 'Acme kickoff notes',
      descriptionHtml: '',
      startsOn: new Date('2026-06-01'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: new Date('2026-06-05'),
      completedById: currentEmployee.id,
      comments: [],
    };

    beforeEach(() => {
      prisma.task.findMany.mockImplementation(
        makeFindManyMock([
          matchesTitle,
          matchesDescription,
          noMatch,
          matchesTitleButCompleted,
        ]),
      );
    });

    it('matches title or description case-insensitively, scoped to the active tab', async () => {
      const result = await service.list(currentEmployee.id, 'todo', 'acme');

      expect(result.map((task) => task.id).sort()).toEqual(
        [matchesTitle.id, matchesDescription.id].sort(),
      );
      expect(
        result.some((task) => task.id === matchesTitleButCompleted.id),
      ).toBe(false);
    });
  });

  describe('counts', () => {
    const myOpenTaskA: TaskRow = {
      id: 'task-open-a',
      title: 'Renew NDA with Acme',
      descriptionHtml: '',
      startsOn: new Date('2026-07-20'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const myOpenTaskB: TaskRow = {
      id: 'task-open-b',
      title: 'Prepare sprint demo',
      descriptionHtml: '',
      startsOn: new Date('2026-07-20'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const myOpenTaskC: TaskRow = {
      id: 'task-open-c',
      title: 'Book travel',
      descriptionHtml: '',
      startsOn: new Date('2026-07-20'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const othersOpenTask: TaskRow = {
      id: 'task-open-others',
      title: 'Not mine',
      descriptionHtml: '',
      startsOn: new Date('2026-07-20'),
      dueOn: null,
      assigneeId: sofia.id,
      assignee: sofia,
      creatorId: currentEmployee.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const myCompletedTask: TaskRow = {
      id: 'task-completed',
      title: 'Already done',
      descriptionHtml: '',
      startsOn: new Date('2026-07-01'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: new Date('2026-07-05'),
      completedById: currentEmployee.id,
      comments: [],
    };

    beforeEach(() => {
      const tasks = [
        myOpenTaskA,
        myOpenTaskB,
        myOpenTaskC,
        othersOpenTask,
        myCompletedTask,
      ];
      prisma.task.findMany.mockImplementation(makeFindManyMock(tasks));
      prisma.task.count.mockImplementation(
        (args: { where?: Record<string, unknown> }) =>
          Promise.resolve(
            tasks.filter((task) => matchesWhere(task, args?.where)).length,
          ),
      );
    });

    it('returns the to do count unaffected by an unrelated search call', async () => {
      await service.list(currentEmployee.id, 'todo', 'acme');

      const result = await service.counts(currentEmployee.id);

      expect(result).toEqual({ todo: 3 });
    });
  });

  describe('complete / incomplete', () => {
    const taskId = 'task-to-complete';
    const updatedTask = {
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
    const reopenedTask = {
      ...updatedTask,
      completedAt: null,
      completedById: null,
    };

    it('stamps completedAt and completedById on complete', async () => {
      prisma.task.update.mockResolvedValue(updatedTask);

      await service.complete(currentEmployee.id, taskId);

      expect(prisma.task.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: taskId },
          data: expect.objectContaining({
            completedAt: expect.any(Date) as Date,
            completedById: currentEmployee.id,
          }) as Record<string, unknown>,
        }),
      );
    });

    it('clears completedAt and completedById on incomplete', async () => {
      prisma.task.update.mockResolvedValue(reopenedTask);

      await service.incomplete(currentEmployee.id, taskId);

      expect(prisma.task.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: taskId },
          data: expect.objectContaining({
            completedAt: null,
            completedById: null,
          }) as Record<string, unknown>,
        }),
      );
    });
  });

  describe('create', () => {
    it('creates one task per assignee for a group assignment', async () => {
      prisma.task.create.mockImplementation(
        (args: { data: Record<string, unknown> }) =>
          Promise.resolve({
            id: `task-for-${String(args.data.assigneeId)}`,
            ...args.data,
            assignee: args.data.assigneeId === sofia.id ? sofia : daniel,
            completedAt: null,
            completedById: null,
            comments: [],
          }),
      );

      const created = await service.create(currentEmployee.id, {
        title: 'Kickoff call',
        startsOn: '2026-08-01',
        assigneeIds: [sofia.id, daniel.id],
      });

      expect(prisma.task.create).toHaveBeenCalledTimes(2);
      expect(
        prisma.task.create.mock.calls.map(
          (call: unknown[]) =>
            (call[0] as { data: { assigneeId: string } }).data.assigneeId,
        ),
      ).toEqual([sofia.id, daniel.id]);
      expect(created).toHaveLength(2);
    });
  });

  describe('to do ordering', () => {
    const dueEarly: TaskRow = {
      id: 'task-due-early',
      title: 'Due soonest',
      descriptionHtml: '',
      startsOn: new Date('2026-07-10'),
      dueOn: new Date('2026-07-30'),
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const dueLate: TaskRow = {
      id: 'task-due-late',
      title: 'Due later',
      descriptionHtml: '',
      startsOn: new Date('2026-07-10'),
      dueOn: new Date('2026-08-15'),
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const noDueStartsEarly: TaskRow = {
      id: 'task-no-due-starts-early',
      title: 'No due date, starts earlier',
      descriptionHtml: '',
      startsOn: new Date('2026-07-20'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };
    const noDueStartsLate: TaskRow = {
      id: 'task-no-due-starts-late',
      title: 'No due date, starts later',
      descriptionHtml: '',
      startsOn: new Date('2026-08-01'),
      dueOn: null,
      assigneeId: currentEmployee.id,
      assignee: currentEmployee,
      creatorId: sofia.id,
      completedAt: null,
      completedById: null,
      comments: [],
    };

    beforeEach(() => {
      prisma.task.findMany.mockImplementation(
        makeFindManyMock([
          noDueStartsLate,
          dueLate,
          noDueStartsEarly,
          dueEarly,
        ]),
      );
    });

    it('orders by dueOn ascending with nulls last, then startsOn ascending', async () => {
      const result = await service.list(currentEmployee.id, 'todo');

      expect(result.map((task) => task.id)).toEqual([
        dueEarly.id,
        dueLate.id,
        noDueStartsEarly.id,
        noDueStartsLate.id,
      ]);
    });
  });
});
