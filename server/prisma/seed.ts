import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { seedAccounts } from './seed-accounts';
import { seedPeople } from './seed-people';
import { seedSettings } from './seed-settings';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL must be set');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg(new Pool({ connectionString })),
});

function utcDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function todayUtc(): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function monthDayInCurrentMonth(day: number, year: number): Date {
  const now = new Date();
  return new Date(Date.UTC(year, now.getUTCMonth(), day));
}

function monthDayInYear(monthDay: string, year: number): Date {
  const [month, day] = monthDay.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

const publicHolidays = [
  {
    name: 'Constitution Day',
    country: 'Ukraine',
    location: 'Kyiv',
    monthDay: '06-28',
  },
  {
    name: 'Independence Day',
    country: 'Ukraine',
    location: 'Kyiv',
    monthDay: '08-24',
  },
  {
    name: 'Constitution Day',
    country: 'Poland',
    location: 'EU',
    monthDay: '05-03',
  },
];

const companyEvents = [{ title: 'All-hands', monthDay: '07-15' }];

const leaveTypes = [
  {
    slug: 'paid-leave',
    name: 'Paid leave',
    icon: 'plane',
    color: 'teal',
    display: 'AVAILABLE' as const,
    sortOrder: 1,
  },
  {
    slug: 'unpaid-leave',
    name: 'Unpaid leave',
    icon: 'sun',
    color: 'orange',
    display: 'USED' as const,
    sortOrder: 2,
  },
  {
    slug: 'sick-leave',
    name: 'Sick leave',
    icon: 'cross',
    color: 'red',
    display: 'AVAILABLE' as const,
    sortOrder: 3,
  },
  {
    slug: 'day-off-absence',
    name: 'The absence and working off on another day',
    icon: 'user-clock',
    color: 'blue',
    display: 'USED' as const,
    sortOrder: 4,
  },
];

const currentUserBalances = [
  { slug: 'paid-leave', availableDays: 7.84, usedDays: 0 },
  { slug: 'unpaid-leave', availableDays: 0, usedDays: 0 },
  { slug: 'sick-leave', availableDays: 5, usedDays: 0 },
  { slug: 'day-off-absence', availableDays: 0, usedDays: 0 },
];

const posts = [
  {
    title: 'Upcoming public holidays',
    publishedAt: daysAgo(90),
    bodyHtml:
      '<p>Please plan your sprints around the office closures coming up this year.</p><ul><li><strong>Spring Break Day</strong> — Monday, 4 May</li><li><strong>Founders Day</strong> — Friday, 12 June</li><li><strong>Summer Recess</strong> — Thursday, 6 August</li></ul><p>The office and support desk stay closed on those dates. Anything urgent goes to the on-call rota.</p>',
  },
  {
    title: 'Learning budget reminder',
    publishedAt: daysAgo(30),
    bodyHtml:
      '<p>Every teammate has an annual learning budget, and a good part of it is still unspent. It resets at the end of the year, so this is a friendly nudge to put it to work while there is time.</p><p>The budget covers anything that makes you better at your craft. Send the invoice to your manager and finance takes care of the rest.</p><ul><li>Conference and meetup tickets, including travel</li><li>Online courses, certifications and exam fees</li><li>Books, subscriptions and reference material</li><li>Language lessons</li></ul><p>The full policy lives in the <a href="https://globalcloud.example.com/handbook/learning-budget" target="_blank" rel="noreferrer">learning budget handbook</a>.</p>',
  },
  {
    title: 'Welcome to the new Home page',
    publishedAt: daysAgo(7),
    bodyHtml:
      '<p>Say hello to the new Home page. Your time-off balances, who is out today, upcoming work anniversaries and company announcements now live in one place, so you no longer have to hunt through separate tools to catch up. Tell us what you would like to see here next.</p>',
  },
];

const tasks = [
  {
    title: 'Submit Q3 budget review',
    descriptionHtml:
      '<p>Walk finance through the Q3 numbers before the deadline.</p>',
    type: 'TASK' as const,
    startsOn: utcDate('2026-07-24'),
    dueOn: utcDate('2026-07-31'),
    assignee: 'Lev Shapiro',
    creator: 'Alina Uzhva',
    completedAt: null as Date | null,
    completedBy: null as string | null,
    associatedTo: null as string | null,
    comments: [
      {
        author: 'Alina Uzhva',
        body: 'Numbers look solid, just double check travel spend.',
        createdAt: new Date('2026-07-25T09:00:00Z'),
      },
      {
        author: 'Aliona Litvinova',
        body: 'Added the engineering cost breakdown to the doc.',
        createdAt: new Date('2026-07-25T10:00:00Z'),
      },
    ],
  },
  {
    title: 'Update onboarding checklist',
    descriptionHtml:
      '<p>Add the new laptop setup steps for engineering hires.</p>',
    type: 'TASK' as const,
    startsOn: utcDate('2026-07-20'),
    dueOn: null as Date | null,
    assignee: 'Lev Shapiro',
    creator: 'Anna Kovaleshchenko',
    completedAt: null as Date | null,
    completedBy: null as string | null,
    associatedTo: null as string | null,
    comments: [],
  },
  {
    title: 'Complete security training',
    descriptionHtml: '<p>Finish the annual security awareness course.</p>',
    type: 'WORKFLOW' as const,
    startsOn: utcDate('2026-07-22'),
    dueOn: utcDate('2026-08-07'),
    assignee: 'Lev Shapiro',
    creator: 'Anna Kovaleshchenko',
    completedAt: null as Date | null,
    completedBy: null as string | null,
    associatedTo: 'Alina Uzhva' as string | null,
    comments: [
      {
        author: 'Anna Kovaleshchenko',
        body: 'Reminder: the course closes at the end of the month.',
        createdAt: new Date('2026-07-25T09:00:00Z'),
      },
    ],
  },
  {
    title: 'Renew NDA with Acme Corp',
    descriptionHtml: '<p>Countersign the renewed agreement and file it.</p>',
    type: 'TASK' as const,
    startsOn: utcDate('2026-07-01'),
    dueOn: utcDate('2026-07-10'),
    assignee: 'Lev Shapiro',
    creator: 'Alina Uzhva',
    completedAt: new Date('2026-07-15T10:00:00Z') as Date | null,
    completedBy: 'Lev Shapiro' as string | null,
    associatedTo: null as string | null,
    comments: [
      {
        author: 'Alina Uzhva',
        body: 'Countersigned copy is filed in the shared drive.',
        createdAt: new Date('2026-07-12T09:00:00Z'),
      },
    ],
  },
  {
    title: 'Prepare handover notes',
    descriptionHtml:
      '<p>Document the deployment runbook before the transfer.</p>',
    type: 'TASK' as const,
    startsOn: utcDate('2026-07-23'),
    dueOn: utcDate('2026-08-03'),
    assignee: 'Alina Uzhva',
    creator: 'Lev Shapiro',
    completedAt: null as Date | null,
    completedBy: null as string | null,
    associatedTo: null as string | null,
    comments: [],
  },
];

const companyLinks = [
  {
    label: 'Website Global Cloud',
    url: 'https://globalcloud.example.com',
    sortOrder: 1,
  },
  {
    label: 'LinkedIn',
    url: 'https://www.linkedin.com/company/globalcloud',
    sortOrder: 2,
  },
  {
    label: 'Instagram',
    url: 'https://www.instagram.com/globalcloud',
    sortOrder: 3,
  },
  {
    label: 'Facebook',
    url: 'https://www.facebook.com/globalcloud',
    sortOrder: 4,
  },
  {
    label: 'Careers',
    url: 'https://globalcloud.example.com/careers',
    sortOrder: 5,
  },
];

const fixtureEmployeeBirthDates = new Map<string, Date>([
  ['Lev Shapiro', utcDate('1995-07-13')],
  ['Alina Uzhva', utcDate('1993-11-02')],
  ['Anna Kovaleshchenko', utcDate('1988-09-06')],
  ['Aliona Litvinova', monthDayInCurrentMonth(15, 1992)],
  ['Anastasiia Chyhrynova', utcDate('1997-01-20')],
]);

async function loadFixtureEmployeeIds() {
  const byName = new Map<string, string>();

  for (const [fullName, birthDate] of fixtureEmployeeBirthDates) {
    const employee = await prisma.employee.findFirstOrThrow({
      where: { fullName },
    });
    await prisma.employee.update({
      where: { id: employee.id },
      data: { birthDate },
    });
    byName.set(fullName, employee.id);
  }

  return byName;
}

async function loadLocationIds() {
  const locations = await prisma.location.findMany();
  return new Map(locations.map((location) => [location.name, location.id]));
}

async function seedPublicHolidays(locationIds: Map<string, string>) {
  const currentYear = todayUtc().getUTCFullYear();

  for (const holiday of publicHolidays) {
    const date = monthDayInYear(holiday.monthDay, currentYear);
    const locationId = locationIds.get(holiday.location) ?? null;
    const existing = await prisma.publicHoliday.findFirst({
      where: { name: holiday.name, country: holiday.country },
    });

    if (existing) {
      await prisma.publicHoliday.update({
        where: { id: existing.id },
        data: { date, locationId },
      });
      continue;
    }

    await prisma.publicHoliday.create({
      data: { name: holiday.name, country: holiday.country, date, locationId },
    });
  }

  const currentMonthHolidayName = 'Team Culture Day';
  const currentMonthDate = monthDayInCurrentMonth(20, currentYear);
  const kyivLocationId = locationIds.get('Kyiv') ?? null;
  const existingCurrentMonthHoliday = await prisma.publicHoliday.findFirst({
    where: { name: currentMonthHolidayName },
  });

  if (existingCurrentMonthHoliday) {
    await prisma.publicHoliday.update({
      where: { id: existingCurrentMonthHoliday.id },
      data: { date: currentMonthDate, locationId: kyivLocationId },
    });
    return;
  }

  await prisma.publicHoliday.create({
    data: {
      name: currentMonthHolidayName,
      country: 'Ukraine',
      date: currentMonthDate,
      locationId: kyivLocationId,
    },
  });
}

async function seedCompanyEvents() {
  const currentYear = todayUtc().getUTCFullYear();

  for (const event of companyEvents) {
    const date = monthDayInYear(event.monthDay, currentYear);
    const existing = await prisma.companyEvent.findFirst({
      where: { title: event.title },
    });

    if (existing) {
      await prisma.companyEvent.update({
        where: { id: existing.id },
        data: { date },
      });
      continue;
    }

    await prisma.companyEvent.create({ data: { title: event.title, date } });
  }
}

async function seedLeaveTypes() {
  const bySlug = new Map<string, string>();

  for (const leaveType of leaveTypes) {
    const record = await prisma.leaveType.upsert({
      where: { slug: leaveType.slug },
      update: leaveType,
      create: leaveType,
    });
    bySlug.set(record.slug, record.id);
  }

  return bySlug;
}

async function seedBalances(
  employeeIds: Map<string, string>,
  leaveTypeIds: Map<string, string>,
) {
  const employeeId = employeeIds.get('Lev Shapiro')!;

  for (const balance of currentUserBalances) {
    const leaveTypeId = leaveTypeIds.get(balance.slug)!;
    await prisma.leaveBalance.upsert({
      where: { employeeId_leaveTypeId: { employeeId, leaveTypeId } },
      update: {
        availableDays: balance.availableDays,
        usedDays: balance.usedDays,
      },
      create: {
        employeeId,
        leaveTypeId,
        availableDays: balance.availableDays,
        usedDays: balance.usedDays,
      },
    });
  }
}

async function seedLeaveRequest(
  employeeIds: Map<string, string>,
  leaveTypeIds: Map<string, string>,
) {
  const employeeId = employeeIds.get('Alina Uzhva')!;
  const leaveTypeId = leaveTypeIds.get('paid-leave')!;
  const today = todayUtc();
  const startDate = addDays(today, -1);
  const endDate = addDays(today, 2);

  const existing = await prisma.leaveRequest.findFirst({
    where: { employeeId, leaveTypeId },
  });

  if (existing) {
    await prisma.leaveRequest.update({
      where: { id: existing.id },
      data: { startDate, endDate, status: 'APPROVED' },
    });
    return;
  }

  await prisma.leaveRequest.create({
    data: { employeeId, leaveTypeId, startDate, endDate, status: 'APPROVED' },
  });
}

async function upsertLeaveRequest(data: {
  employeeId: string;
  leaveTypeId: string;
  startDate: Date;
  endDate: Date;
  status: 'PENDING' | 'APPROVED' | 'DECLINED';
}) {
  const existing = await prisma.leaveRequest.findFirst({
    where: {
      employeeId: data.employeeId,
      leaveTypeId: data.leaveTypeId,
      status: data.status,
    },
  });

  if (existing) {
    await prisma.leaveRequest.update({
      where: { id: existing.id },
      data: { startDate: data.startDate, endDate: data.endDate },
    });
    return;
  }

  await prisma.leaveRequest.create({ data });
}

async function seedAdditionalLeaveRequests(
  employeeIds: Map<string, string>,
  leaveTypeIds: Map<string, string>,
) {
  const today = todayUtc();

  await upsertLeaveRequest({
    employeeId: employeeIds.get('Aliona Litvinova')!,
    leaveTypeId: leaveTypeIds.get('sick-leave')!,
    startDate: addDays(today, 3),
    endDate: addDays(today, 4),
    status: 'PENDING',
  });

  await upsertLeaveRequest({
    employeeId: employeeIds.get('Anastasiia Chyhrynova')!,
    leaveTypeId: leaveTypeIds.get('unpaid-leave')!,
    startDate: addDays(today, -20),
    endDate: addDays(today, 25),
    status: 'APPROVED',
  });
}

async function seedPosts(employeeIds: Map<string, string>) {
  const authorId = employeeIds.get('Anna Kovaleshchenko')!;
  const byTitle = new Map<string, string>();

  for (const post of posts) {
    const existing = await prisma.post.findFirst({
      where: { title: post.title },
    });

    if (existing) {
      const record = await prisma.post.update({
        where: { id: existing.id },
        data: { ...post, authorId },
      });
      byTitle.set(record.title, record.id);
      continue;
    }

    const record = await prisma.post.create({ data: { ...post, authorId } });
    byTitle.set(record.title, record.id);
  }

  return byTitle;
}

async function seedReactions(
  employeeIds: Map<string, string>,
  postIds: Map<string, string>,
) {
  const postId = postIds.get('Welcome to the new Home page')!;
  const employeeId = employeeIds.get('Aliona Litvinova')!;
  const emoji = '🎉';

  await prisma.postReaction.upsert({
    where: { postId_employeeId_emoji: { postId, employeeId, emoji } },
    update: {},
    create: { postId, employeeId, emoji },
  });
}

async function seedCompanyLinks() {
  for (const link of companyLinks) {
    const existing = await prisma.companyLink.findFirst({
      where: { label: link.label },
    });

    if (existing) {
      await prisma.companyLink.update({
        where: { id: existing.id },
        data: { url: link.url, sortOrder: link.sortOrder },
      });
      continue;
    }

    await prisma.companyLink.create({ data: link });
  }
}

async function seedTasks(employeeIds: Map<string, string>) {
  await prisma.taskActivity.deleteMany({});
  await prisma.taskComment.deleteMany({});
  await prisma.task.deleteMany({});

  for (const task of tasks) {
    const creatorId = employeeIds.get(task.creator)!;
    const createdTask = await prisma.task.create({
      data: {
        title: task.title,
        descriptionHtml: task.descriptionHtml,
        type: task.type,
        startsOn: task.startsOn,
        dueOn: task.dueOn,
        assigneeId: employeeIds.get(task.assignee)!,
        creatorId,
        completedAt: task.completedAt,
        completedById: task.completedBy
          ? employeeIds.get(task.completedBy)!
          : null,
        associatedToId: task.associatedTo
          ? employeeIds.get(task.associatedTo)!
          : null,
      },
    });

    await prisma.taskActivity.create({
      data: {
        taskId: createdTask.id,
        kind: 'CREATED',
        actorId: creatorId,
        createdAt: task.startsOn,
      },
    });

    for (const comment of task.comments) {
      const createdComment = await prisma.taskComment.create({
        data: {
          taskId: createdTask.id,
          authorId: employeeIds.get(comment.author)!,
          body: comment.body,
          createdAt: comment.createdAt,
        },
      });

      await prisma.taskActivity.create({
        data: {
          taskId: createdTask.id,
          kind: 'COMMENTED',
          actorId: employeeIds.get(comment.author)!,
          commentId: createdComment.id,
          createdAt: comment.createdAt,
        },
      });
    }

    if (task.completedAt) {
      await prisma.taskActivity.create({
        data: {
          taskId: createdTask.id,
          kind: 'COMPLETED',
          actorId: task.completedBy ? employeeIds.get(task.completedBy)! : null,
          createdAt: task.completedAt,
        },
      });
    }
  }
}

async function main() {
  await seedPeople(prisma);
  await seedSettings(prisma);
  await seedAccounts(prisma);
  const locationIds = await loadLocationIds();
  await seedPublicHolidays(locationIds);
  await seedCompanyEvents();
  const employeeIds = await loadFixtureEmployeeIds();
  const leaveTypeIds = await seedLeaveTypes();
  await seedBalances(employeeIds, leaveTypeIds);
  await seedLeaveRequest(employeeIds, leaveTypeIds);
  await seedAdditionalLeaveRequests(employeeIds, leaveTypeIds);
  const postIds = await seedPosts(employeeIds);
  await seedReactions(employeeIds, postIds);
  await seedCompanyLinks();
  await seedTasks(employeeIds);

  console.log('Seed complete');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
