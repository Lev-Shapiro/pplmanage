import { PrismaClient } from '../src/generated/prisma/client';
import { PasswordService } from '../src/auth/password.service';

const ADMINISTRATORS_ROLE_SLUG = 'administrators';

async function backfillAdministratorsRoleSlug(prisma: PrismaClient): Promise<void> {
  const administratorsRole = await prisma.role.findFirst({
    where: { name: 'Administrators' },
  });
  if (!administratorsRole) return;
  if (administratorsRole.slug === ADMINISTRATORS_ROLE_SLUG) return;

  await prisma.role.update({
    where: { id: administratorsRole.id },
    data: { slug: ADMINISTRATORS_ROLE_SLUG },
  });
}

export async function seedAccounts(prisma: PrismaClient): Promise<void> {
  const seedPassword = process.env.SEED_USER_PASSWORD;
  if (!seedPassword) {
    throw new Error('SEED_USER_PASSWORD must be set to seed user accounts');
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed user accounts in production');
  }

  await prisma.session.deleteMany({});
  await prisma.userAccount.deleteMany({});

  const passwordService = new PasswordService();
  const passwordHash = await passwordService.hash(seedPassword);

  const employees = await prisma.employee.findMany({
    where: { email: { not: null } },
    select: { id: true, email: true },
  });

  const seenEmails = new Set<string>();
  const accounts: { employeeId: string; email: string; passwordHash: string }[] = [];

  for (const employee of employees) {
    if (!employee.email) continue;
    const email = employee.email.toLowerCase();
    if (seenEmails.has(email)) continue;
    seenEmails.add(email);

    accounts.push({ employeeId: employee.id, email, passwordHash });
  }

  await prisma.userAccount.createMany({ data: accounts });

  await backfillAdministratorsRoleSlug(prisma);
}
