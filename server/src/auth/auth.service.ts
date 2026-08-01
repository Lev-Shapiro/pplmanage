import { createHash, randomBytes } from 'crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../shared/database/prisma.service';
import { PasswordService } from './password.service';
import {
  ABSOLUTE_TTL_MS,
  IDLE_TTL_MS,
  LOCKOUT_MS,
  MAX_FAILED_ATTEMPTS,
} from './session-cookie';

const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';
const ADMINISTRATORS_ROLE_SLUG = 'administrators';

type AccountWithRoles = Prisma.UserAccountGetPayload<{
  include: {
    employee: {
      include: {
        roles: {
          include: {
            role: true;
          };
        };
      };
    };
  };
}>;

const ACCOUNT_INCLUDE = {
  employee: {
    include: {
      roles: {
        include: {
          role: true,
        },
      },
    },
  },
} as const;

export interface SessionUser {
  employeeId: string;
  accountId: string;
  email: string;
  fullName: string;
  isAdmin: boolean;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function isRecordNotFoundError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2025'
  );
}

function isAdminAccount(account: Pick<AccountWithRoles, 'employee'>): boolean {
  return account.employee.roles.some(
    (employeeRole) => employeeRole.role.slug === ADMINISTRATORS_ROLE_SLUG,
  );
}

function toSessionUser(account: AccountWithRoles): SessionUser {
  return {
    employeeId: account.employeeId,
    accountId: account.id,
    email: account.email,
    fullName: account.employee.fullName,
    isAdmin: isAdminAccount(account),
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
  ) {}

  async signIn(
    email: string,
    password: string,
    userAgent?: string,
  ): Promise<{ token: string; user: SessionUser }> {
    const account = await this.prisma.userAccount.findUnique({
      where: { email: email.toLowerCase() },
      include: ACCOUNT_INCLUDE,
    });

    if (!account) {
      await this.passwordService.verifyDummy(password);
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    if (account.lockedUntil && account.lockedUntil.getTime() > Date.now()) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    const verified = await this.passwordService.verify(
      account.passwordHash,
      password,
    );

    if (!verified) {
      const data: Prisma.UserAccountUpdateInput = {
        failedAttempts: { increment: 1 },
      };
      if (account.failedAttempts + 1 >= MAX_FAILED_ATTEMPTS) {
        data.lockedUntil = new Date(Date.now() + LOCKOUT_MS);
      }
      await this.prisma.userAccount.update({
        where: { id: account.id },
        data,
      });
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    if (!account.isActive) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    await this.prisma.userAccount.update({
      where: { id: account.id },
      data: {
        failedAttempts: 0,
        lockedUntil: null,
        lastLoginAt: new Date(Date.now()),
      },
    });

    await this.prisma.session.deleteMany({
      where: {
        accountId: account.id,
        expiresAt: { lt: new Date(Date.now()) },
      },
    });

    const token = randomBytes(32).toString('base64url');
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + IDLE_TTL_MS);
    const truncatedUserAgent = userAgent?.slice(0, 255);

    await this.prisma.session.create({
      data: {
        tokenHash,
        accountId: account.id,
        expiresAt,
        userAgent: truncatedUserAgent,
      },
    });

    return { token, user: toSessionUser(account) };
  }

  async resolveSession(token: string): Promise<SessionUser | null> {
    const tokenHash = hashToken(token);
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: {
        account: {
          include: ACCOUNT_INCLUDE,
        },
      },
    });

    if (!session) return null;
    if (session.expiresAt.getTime() <= Date.now()) return null;
    if (!session.account.isActive) return null;

    const now = Date.now();
    const expiresAt = new Date(
      Math.min(
        now + IDLE_TTL_MS,
        session.createdAt.getTime() + ABSOLUTE_TTL_MS,
      ),
    );

    try {
      await this.prisma.session.update({
        where: { tokenHash },
        data: {
          expiresAt,
          lastSeenAt: new Date(now),
        },
      });
    } catch (error) {
      if (isRecordNotFoundError(error)) return null;
      throw error;
    }

    return toSessionUser(session.account);
  }

  async signOut(token: string): Promise<void> {
    const tokenHash = hashToken(token);
    try {
      await this.prisma.session.delete({ where: { tokenHash } });
    } catch (error) {
      if (isRecordNotFoundError(error)) return;
      throw error;
    }
  }
}
