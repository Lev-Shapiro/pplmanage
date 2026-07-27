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
        'jobTitle',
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

describe('20260727143030_people_directory_models', () => {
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
        'positionId',
        'departmentId',
        'locationId',
        'divisionId',
        'managerId',
        'email',
        'workType',
        'jobLevel',
        'status',
      ]),
    );
  });

  it('Position table exists with its columns', async () => {
    expect(await tableExists('Position')).toBe(true);
    expect(await tableColumns('Position')).toEqual(
      expect.arrayContaining(['id', 'name', 'sortOrder']),
    );
  });

  it('Location table exists with its columns', async () => {
    expect(await tableExists('Location')).toBe(true);
    expect(await tableColumns('Location')).toEqual(
      expect.arrayContaining(['id', 'name', 'sortOrder']),
    );
  });

  it('Division table exists with its columns', async () => {
    expect(await tableExists('Division')).toBe(true);
    expect(await tableColumns('Division')).toEqual(
      expect.arrayContaining(['id', 'name', 'sortOrder']),
    );
  });

  it('Department table exists with its columns', async () => {
    expect(await tableExists('Department')).toBe(true);
    expect(await tableColumns('Department')).toEqual(
      expect.arrayContaining([
        'id',
        'name',
        'parentId',
        'headId',
        'headName',
        'directHeadcount',
        'sortOrder',
      ]),
    );
  });

  it('Team table exists with its columns', async () => {
    expect(await tableExists('Team')).toBe(true);
    expect(await tableColumns('Team')).toEqual(
      expect.arrayContaining(['id', 'name', 'leadId', 'sortOrder']),
    );
  });

  it('TeamMember table exists with its columns', async () => {
    expect(await tableExists('TeamMember')).toBe(true);
    expect(await tableColumns('TeamMember')).toEqual(
      expect.arrayContaining(['id', 'teamId', 'employeeId']),
    );
  });
});
