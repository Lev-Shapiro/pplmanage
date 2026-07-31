import 'dotenv/config';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

afterAll(async () => {
  await pool.end();
});

async function tableExists(tableName: string): Promise<boolean> {
  const result = await pool.query<{ exists: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = $1
     ) AS exists`,
    [tableName],
  );
  return result.rows[0].exists;
}

async function tableColumns(tableName: string): Promise<string[]> {
  const result = await pool.query<{ column_name: string }>(
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1
     ORDER BY ordinal_position`,
    [tableName],
  );
  return result.rows.map((row) => row.column_name);
}

async function enumValues(typeName: string): Promise<string[]> {
  const result = await pool.query<{ enumlabel: string }>(
    `SELECT e.enumlabel FROM pg_enum e
     JOIN pg_type t ON t.oid = e.enumtypid
     WHERE t.typname = $1
     ORDER BY e.enumsortorder`,
    [typeName],
  );
  return result.rows.map((row) => row.enumlabel);
}

describe('20260726140636_init', () => {
  it('Item table exists', async () => {
    expect(await tableExists('Item')).toBe(true);
  });

  it('Item has its columns', async () => {
    const columns = await tableColumns('Item');
    expect(columns).toEqual(
      expect.arrayContaining(['id', 'name', 'createdAt']),
    );
  });
});

describe('20260726180750_home_dashboard_models', () => {
  it('BalanceDisplay enum has correct values', async () => {
    expect(await enumValues('BalanceDisplay')).toEqual(['AVAILABLE', 'USED']);
  });

  it('LeaveRequestStatus enum has correct values', async () => {
    expect(await enumValues('LeaveRequestStatus')).toEqual([
      'PENDING',
      'APPROVED',
      'DECLINED',
    ]);
  });

  it('Employee table exists with its columns', async () => {
    expect(await tableExists('Employee')).toBe(true);
    expect(await tableColumns('Employee')).toEqual(
      expect.arrayContaining([
        'id',
        'fullName',
        'avatarUrl',
        'hireDate',
        'isCurrentUser',
        'createdAt',
      ]),
    );
  });

  it('LeaveType table exists with its columns', async () => {
    expect(await tableExists('LeaveType')).toBe(true);
    expect(await tableColumns('LeaveType')).toEqual(
      expect.arrayContaining([
        'id',
        'slug',
        'name',
        'icon',
        'color',
        'display',
        'sortOrder',
      ]),
    );
  });

  it('LeaveBalance table exists with its columns', async () => {
    expect(await tableExists('LeaveBalance')).toBe(true);
    expect(await tableColumns('LeaveBalance')).toEqual(
      expect.arrayContaining([
        'id',
        'employeeId',
        'leaveTypeId',
        'availableDays',
        'usedDays',
      ]),
    );
  });

  it('LeaveRequest table exists with its columns', async () => {
    expect(await tableExists('LeaveRequest')).toBe(true);
    expect(await tableColumns('LeaveRequest')).toEqual(
      expect.arrayContaining([
        'id',
        'employeeId',
        'leaveTypeId',
        'startDate',
        'endDate',
        'comment',
        'status',
        'createdAt',
      ]),
    );
  });

  it('Post table exists with its columns', async () => {
    expect(await tableExists('Post')).toBe(true);
    expect(await tableColumns('Post')).toEqual(
      expect.arrayContaining([
        'id',
        'authorId',
        'title',
        'bodyHtml',
        'publishedAt',
      ]),
    );
  });

  it('PostReaction table exists with its columns', async () => {
    expect(await tableExists('PostReaction')).toBe(true);
    expect(await tableColumns('PostReaction')).toEqual(
      expect.arrayContaining([
        'id',
        'postId',
        'employeeId',
        'emoji',
        'createdAt',
      ]),
    );
  });

  it('CompanyLink table exists with its columns', async () => {
    expect(await tableExists('CompanyLink')).toBe(true);
    expect(await tableColumns('CompanyLink')).toEqual(
      expect.arrayContaining(['id', 'label', 'url', 'sortOrder']),
    );
  });
});

describe('20260727120000_tasks', () => {
  it('TaskType enum has correct values', async () => {
    expect(await enumValues('TaskType')).toEqual(['TASK', 'WORKFLOW']);
  });

  it('Task table exists with its columns', async () => {
    expect(await tableExists('Task')).toBe(true);
    expect(await tableColumns('Task')).toEqual(
      expect.arrayContaining([
        'id',
        'title',
        'descriptionHtml',
        'type',
        'startsOn',
        'dueOn',
        'assigneeId',
        'creatorId',
        'completedAt',
        'completedById',
        'createdAt',
      ]),
    );
  });

  it('TaskComment table exists with its columns', async () => {
    expect(await tableExists('TaskComment')).toBe(true);
    expect(await tableColumns('TaskComment')).toEqual(
      expect.arrayContaining(['id', 'taskId', 'authorId', 'body', 'createdAt']),
    );
  });
});

describe('20260727130000_task_activity', () => {
  it('TaskActivityKind enum has correct values', async () => {
    expect(await enumValues('TaskActivityKind')).toEqual([
      'CREATED',
      'COMPLETED',
      'REOPENED',
      'COMMENTED',
    ]);
  });

  it('TaskActivity table exists with its columns', async () => {
    expect(await tableExists('TaskActivity')).toBe(true);
    expect(await tableColumns('TaskActivity')).toEqual(
      expect.arrayContaining([
        'id',
        'taskId',
        'kind',
        'actorId',
        'commentId',
        'createdAt',
      ]),
    );
  });

  it('Task table has the associatedToId column', async () => {
    expect(await tableColumns('Task')).toContain('associatedToId');
  });
});

describe('20260727142718_calendar_models', () => {
  it('Position table exists with its columns', async () => {
    expect(await tableExists('Position')).toBe(true);
    expect(await tableColumns('Position')).toEqual(
      expect.arrayContaining(['id', 'name', 'sortOrder']),
    );
  });

  it('Department table exists with its columns', async () => {
    expect(await tableExists('Department')).toBe(true);
    expect(await tableColumns('Department')).toEqual(
      expect.arrayContaining(['id', 'name', 'parentId', 'sortOrder']),
    );
  });

  it('Division table exists with its columns', async () => {
    expect(await tableExists('Division')).toBe(true);
    expect(await tableColumns('Division')).toEqual(
      expect.arrayContaining(['id', 'name', 'sortOrder']),
    );
  });

  it('Location table exists with its columns', async () => {
    expect(await tableExists('Location')).toBe(true);
    expect(await tableColumns('Location')).toEqual(
      expect.arrayContaining(['id', 'name', 'sortOrder']),
    );
  });

  it('Team table exists with its columns', async () => {
    expect(await tableExists('Team')).toBe(true);
    expect(await tableColumns('Team')).toEqual(
      expect.arrayContaining(['id', 'name', 'sortOrder']),
    );
  });

  it('PublicHoliday table exists with its columns', async () => {
    expect(await tableExists('PublicHoliday')).toBe(true);
    expect(await tableColumns('PublicHoliday')).toEqual(
      expect.arrayContaining(['id', 'name', 'date', 'country', 'locationId']),
    );
  });

  it('CompanyEvent table exists with its columns', async () => {
    expect(await tableExists('CompanyEvent')).toBe(true);
    expect(await tableColumns('CompanyEvent')).toEqual(
      expect.arrayContaining(['id', 'title', 'date']),
    );
  });

  it('Employee gained the directory and calendar columns', async () => {
    const columns = await tableColumns('Employee');
    expect(columns).toEqual(
      expect.arrayContaining([
        'birthDate',
        'positionId',
        'departmentId',
        'divisionId',
        'locationId',
        'teamId',
      ]),
    );
  });

  it('Employee no longer has a jobTitle column', async () => {
    expect(await tableColumns('Employee')).not.toContain('jobTitle');
  });
});

describe('20260728211717_people_directory_models', () => {
  it('WorkType enum has correct values', async () => {
    expect(await enumValues('WorkType')).toEqual([
      'BENCH',
      'CAREER_BREAK',
      'FREELANCE',
      'FULL_TIME',
      'PART_TIME',
    ]);
  });

  it('JobLevel enum has correct values', async () => {
    expect(await enumValues('JobLevel')).toEqual([
      'SENIOR',
      'MIDDLE',
      'JUNIOR',
      'LEAD',
      'ENTRY',
      'EXECUTIVE',
      'TEAM_LEAD',
    ]);
  });

  it('EmployeeStatus enum has correct values', async () => {
    expect(await enumValues('EmployeeStatus')).toEqual(['EMPLOYED']);
  });

  it('Employee has its new directory columns', async () => {
    const columns = await tableColumns('Employee');
    expect(columns).toEqual(
      expect.arrayContaining([
        'email',
        'workType',
        'jobLevel',
        'status',
        'managerId',
      ]),
    );
  });

  it('Department has its new head columns', async () => {
    const columns = await tableColumns('Department');
    expect(columns).toEqual(
      expect.arrayContaining(['headId', 'headName', 'directHeadcount']),
    );
  });

  it('Team has its new leadId column', async () => {
    expect(await tableColumns('Team')).toContain('leadId');
  });

  it('TeamMember table exists with its columns', async () => {
    expect(await tableExists('TeamMember')).toBe(true);
    expect(await tableColumns('TeamMember')).toEqual(
      expect.arrayContaining(['id', 'teamId', 'employeeId']),
    );
  });
});

describe('20260729120000_people_external_id', () => {
  it('Employee has the externalId column', async () => {
    expect(await tableColumns('Employee')).toContain('externalId');
  });

  it('Department has the externalId column', async () => {
    expect(await tableColumns('Department')).toContain('externalId');
  });

  it('Team has the externalId column', async () => {
    expect(await tableColumns('Team')).toContain('externalId');
  });
});

describe('20260729140000_settings_models', () => {
  it('PeopleFieldTab enum has correct values', async () => {
    expect(await enumValues('PeopleFieldTab')).toEqual([
      'PERSONAL',
      'WORK',
      'COMPENSATION',
    ]);
  });

  it('PeopleFieldType enum has correct values', async () => {
    expect(await enumValues('PeopleFieldType')).toEqual([
      'SYSTEM',
      'SINGLE_LINE_TEXT',
      'MULTI_LINE_TEXT',
      'SINGLE_SELECT',
      'MULTI_SELECT',
      'DATE',
      'NUMBER',
    ]);
  });

  it('RoleType enum has correct values', async () => {
    expect(await enumValues('RoleType')).toEqual(['SYSTEM', 'CUSTOM']);
  });

  it('PermissionAccess enum has correct values', async () => {
    expect(await enumValues('PermissionAccess')).toEqual([
      'NONE',
      'VIEW',
      'EDIT',
    ]);
  });

  it('PeopleFieldGroup table exists with its columns', async () => {
    expect(await tableExists('PeopleFieldGroup')).toBe(true);
    expect(await tableColumns('PeopleFieldGroup')).toEqual(
      expect.arrayContaining([
        'id',
        'tab',
        'slug',
        'name',
        'order',
        'isSystem',
        'supportsHistory',
      ]),
    );
  });

  it('PeopleField table exists with its columns', async () => {
    expect(await tableExists('PeopleField')).toBe(true);
    expect(await tableColumns('PeopleField')).toEqual(
      expect.arrayContaining([
        'id',
        'groupId',
        'name',
        'type',
        'description',
        'options',
        'isSystem',
        'isRequired',
        'isEnabled',
        'order',
      ]),
    );
  });

  it('ProfileSummaryField table exists with its columns', async () => {
    expect(await tableExists('ProfileSummaryField')).toBe(true);
    expect(await tableColumns('ProfileSummaryField')).toEqual(
      expect.arrayContaining(['id', 'fieldId', 'order']),
    );
  });

  it('Role table exists with its columns', async () => {
    expect(await tableExists('Role')).toBe(true);
    expect(await tableColumns('Role')).toEqual(
      expect.arrayContaining(['id', 'name', 'description', 'type', 'order']),
    );
  });

  it('EmployeeRole table exists with its columns', async () => {
    expect(await tableExists('EmployeeRole')).toBe(true);
    expect(await tableColumns('EmployeeRole')).toEqual(
      expect.arrayContaining(['id', 'employeeId', 'roleId']),
    );
  });

  it('RolePermission table exists with its columns', async () => {
    expect(await tableExists('RolePermission')).toBe(true);
    expect(await tableColumns('RolePermission')).toEqual(
      expect.arrayContaining([
        'id',
        'roleId',
        'key',
        'enabled',
        'access',
        'values',
      ]),
    );
  });

  it('RoleFieldPermission table exists with its columns', async () => {
    expect(await tableExists('RoleFieldPermission')).toBe(true);
    expect(await tableColumns('RoleFieldPermission')).toEqual(
      expect.arrayContaining(['id', 'roleId', 'fieldId', 'access']),
    );
  });
});

describe('20260731120000_auth_models', () => {
  it('UserAccount table exists with its columns', async () => {
    expect(await tableExists('UserAccount')).toBe(true);
    expect(await tableColumns('UserAccount')).toEqual(
      expect.arrayContaining([
        'id',
        'employeeId',
        'email',
        'passwordHash',
        'isActive',
        'failedAttempts',
        'lockedUntil',
        'lastLoginAt',
        'createdAt',
      ]),
    );
  });

  it('Session table exists with its columns', async () => {
    expect(await tableExists('Session')).toBe(true);
    expect(await tableColumns('Session')).toEqual(
      expect.arrayContaining([
        'id',
        'tokenHash',
        'accountId',
        'expiresAt',
        'lastSeenAt',
        'createdAt',
        'userAgent',
      ]),
    );
  });

  it('Role has a slug column', async () => {
    expect(await tableColumns('Role')).toEqual(
      expect.arrayContaining(['slug']),
    );
  });
});
