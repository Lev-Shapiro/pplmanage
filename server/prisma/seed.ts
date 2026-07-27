import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../src/generated/prisma/client';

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

const employees = [
  {
    fullName: 'Lev Shapiro',
    jobTitle: 'Software Engineer',
    avatarUrl: null,
    hireDate: utcDate('2024-03-18'),
    isCurrentUser: true,
  },
  {
    fullName: 'Olena Petrenko',
    jobTitle: 'Head of HR',
    avatarUrl: null,
    hireDate: utcDate('2021-09-06'),
    isCurrentUser: false,
  },
  {
    fullName: 'Daniel Weber',
    jobTitle: 'Backend Engineer',
    avatarUrl: null,
    hireDate: utcDate('2023-07-14'),
    isCurrentUser: false,
  },
  {
    fullName: 'Sofia Rossi',
    jobTitle: 'Project Manager',
    avatarUrl: null,
    hireDate: utcDate('2022-11-02'),
    isCurrentUser: false,
  },
  {
    fullName: 'Iryna Bondar',
    jobTitle: 'QA Engineer',
    avatarUrl: null,
    hireDate: utcDate('2025-01-20'),
    isCurrentUser: false,
  },
];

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

async function seedEmployees() {
  const byName = new Map<string, string>();

  for (const employee of employees) {
    const existing = await prisma.employee.findFirst({
      where: { fullName: employee.fullName },
    });
    const record =
      existing ?? (await prisma.employee.create({ data: employee }));
    byName.set(record.fullName, record.id);
  }

  return byName;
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
  const employeeId = employeeIds.get('Sofia Rossi')!;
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

async function seedPosts(employeeIds: Map<string, string>) {
  const authorId = employeeIds.get('Olena Petrenko')!;
  const byTitle = new Map<string, string>();

  for (const post of posts) {
    const existing = await prisma.post.findFirst({
      where: { title: post.title },
    });
    const record =
      existing ?? (await prisma.post.create({ data: { ...post, authorId } }));
    byTitle.set(record.title, record.id);
  }

  return byTitle;
}

async function seedReactions(
  employeeIds: Map<string, string>,
  postIds: Map<string, string>,
) {
  const postId = postIds.get('Welcome to the new Home page')!;
  const employeeId = employeeIds.get('Daniel Weber')!;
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

async function main() {
  const employeeIds = await seedEmployees();
  const leaveTypeIds = await seedLeaveTypes();
  await seedBalances(employeeIds, leaveTypeIds);
  await seedLeaveRequest(employeeIds, leaveTypeIds);
  const postIds = await seedPosts(employeeIds);
  await seedReactions(employeeIds, postIds);
  await seedCompanyLinks();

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
