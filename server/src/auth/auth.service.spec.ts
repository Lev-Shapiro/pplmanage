import { createHash } from 'crypto';
import { UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../shared/database/prisma.service';
import { AuthService } from './auth.service';
import { PasswordService } from './password.service';
import {
  ABSOLUTE_TTL_MS,
  IDLE_TTL_MS,
  LOCKOUT_MS,
  MAX_FAILED_ATTEMPTS,
} from './session-cookie';

const FIXED_NOW = new Date('2024-01-15T12:00:00.000Z').getTime();
const FIXTURE_PASSWORD = 'fixture-devpassword';
const FIXTURE_TOKEN = 'fixture-raw-session-token';
const FIXTURE_TOKEN_HASH = createHash('sha256')
  .update(FIXTURE_TOKEN)
  .digest('hex');

interface RoleFixture {
  role: { slug: string };
}

function employeeFixture(roles: RoleFixture[] = []) {
  return {
    id: 'employee-1',
    fullName: 'Ada Lovelace',
    roles,
  };
}

function accountFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: 'account-1',
    employeeId: 'employee-1',
    email: 'ada@globalcloudteam.example',
    passwordHash: 'stored-hash-fixture',
    isActive: true,
    failedAttempts: 0,
    lockedUntil: null as Date | null,
    lastLoginAt: null as Date | null,
    createdAt: new Date(FIXED_NOW),
    employee: employeeFixture(),
    ...overrides,
  };
}

function sessionFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: 'session-1',
    tokenHash: FIXTURE_TOKEN_HASH,
    accountId: 'account-1',
    createdAt: new Date(FIXED_NOW),
    expiresAt: new Date(FIXED_NOW + 1000),
    lastSeenAt: new Date(FIXED_NOW),
    userAgent: null,
    account: accountFixture(),
    ...overrides,
  };
}

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    userAccount: Record<string, jest.Mock>;
    session: Record<string, jest.Mock>;
  };
  let passwordService: {
    verify: jest.Mock;
    verifyDummy: jest.Mock;
    hash: jest.Mock;
  };

  beforeEach(async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick'] });
    jest.setSystemTime(FIXED_NOW);

    prisma = {
      userAccount: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      session: {
        create: jest.fn(),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    passwordService = {
      verify: jest.fn(),
      verifyDummy: jest.fn().mockResolvedValue(undefined),
      hash: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: PasswordService, useValue: passwordService },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('signIn', () => {
    it('issues a session and stores only the token hash, never the raw token', async () => {
      prisma.userAccount.findUnique.mockResolvedValue(accountFixture());
      passwordService.verify.mockResolvedValue(true);
      prisma.userAccount.update.mockResolvedValue(accountFixture());
      prisma.session.create.mockResolvedValue(sessionFixture());

      const sessionCreateMock = prisma.session.create as jest.Mock<
        Promise<ReturnType<typeof sessionFixture>>,
        [{ data: { tokenHash: string } }?]
      >;
      const { token } = await service.signIn(
        'ada@globalcloudteam.example',
        FIXTURE_PASSWORD,
      );

      const created = sessionCreateMock.mock.calls[0]?.[0]?.data as {
        tokenHash: string;
      };
      expect(created.tokenHash).not.toBe(token);
      expect(created.tokenHash).toBe(
        createHash('sha256').update(token).digest('hex'),
      );
      expect(JSON.stringify(created)).not.toContain(token);
    });

    it('returns the same error for an unknown email as for a wrong password', async () => {
      prisma.userAccount.findUnique.mockResolvedValueOnce(null);
      const unknownEmailError = await service
        .signIn('nobody@globalcloudteam.example', FIXTURE_PASSWORD)
        .catch((error: unknown) => error);

      prisma.userAccount.findUnique.mockResolvedValueOnce(accountFixture());
      passwordService.verify.mockResolvedValueOnce(false);
      prisma.userAccount.update.mockResolvedValueOnce(accountFixture());
      const wrongPasswordError = await service
        .signIn('ada@globalcloudteam.example', 'wrong-fixture-password')
        .catch((error: unknown) => error);

      expect(unknownEmailError).toBeInstanceOf(UnauthorizedException);
      expect(wrongPasswordError).toBeInstanceOf(UnauthorizedException);
      expect((unknownEmailError as UnauthorizedException).message).toBe(
        'Invalid email or password',
      );
      expect((wrongPasswordError as UnauthorizedException).message).toBe(
        'Invalid email or password',
      );
    });

    it('verifies against a dummy hash when the account does not exist', async () => {
      prisma.userAccount.findUnique.mockResolvedValue(null);

      await expect(
        service.signIn('nobody@globalcloudteam.example', FIXTURE_PASSWORD),
      ).rejects.toThrow(UnauthorizedException);

      expect(passwordService.verifyDummy).toHaveBeenCalledWith(
        FIXTURE_PASSWORD,
      );
      expect(passwordService.verify).not.toHaveBeenCalled();
    });

    it('rejects an inactive account with the same generic error', async () => {
      prisma.userAccount.findUnique.mockResolvedValue(
        accountFixture({ isActive: false }),
      );
      passwordService.verify.mockResolvedValue(true);

      await expect(
        service.signIn('ada@globalcloudteam.example', FIXTURE_PASSWORD),
      ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
    });

    it('uses an atomic increment for failedAttempts instead of a racy read-modify-write', async () => {
      prisma.userAccount.findUnique.mockResolvedValue(
        accountFixture({ failedAttempts: 0 }),
      );
      passwordService.verify.mockResolvedValue(false);
      prisma.userAccount.update.mockResolvedValue(accountFixture());

      await expect(
        service.signIn('ada@globalcloudteam.example', 'wrong-fixture-password'),
      ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));

      const updateArgsMock = prisma.userAccount.update as jest.Mock<
        Promise<unknown>,
        [{ data: { failedAttempts: unknown } }?]
      >;
      const updateArgs = updateArgsMock.mock.calls[0]?.[0] as {
        data: { failedAttempts: unknown };
      };
      expect(updateArgs.data.failedAttempts).toEqual({ increment: 1 });
    });

    it('locks the account for 15 minutes after five consecutive failures', async () => {
      prisma.userAccount.findUnique.mockResolvedValue(
        accountFixture({ failedAttempts: MAX_FAILED_ATTEMPTS - 1 }),
      );
      passwordService.verify.mockResolvedValue(false);
      prisma.userAccount.update.mockResolvedValue(
        accountFixture({ failedAttempts: MAX_FAILED_ATTEMPTS }),
      );

      await expect(
        service.signIn('ada@globalcloudteam.example', 'wrong-fixture-password'),
      ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));

      const updateArgsMock = prisma.userAccount.update as jest.Mock<
        Promise<unknown>,
        [{ data: { failedAttempts: unknown; lockedUntil?: Date } }?]
      >;
      const updateArgs = updateArgsMock.mock.calls[0]?.[0] as {
        data: { failedAttempts: unknown; lockedUntil?: Date };
      };
      expect(updateArgs.data.failedAttempts).toEqual({ increment: 1 });
      expect(updateArgs.data.lockedUntil).toEqual(
        new Date(FIXED_NOW + LOCKOUT_MS),
      );
    });

    it('clears failedAttempts and lockedUntil on a successful sign-in', async () => {
      prisma.userAccount.findUnique.mockResolvedValue(
        accountFixture({ failedAttempts: 3, lockedUntil: null }),
      );
      passwordService.verify.mockResolvedValue(true);
      prisma.userAccount.update.mockResolvedValue(accountFixture());
      prisma.session.create.mockResolvedValue(sessionFixture());

      await service.signIn('ada@globalcloudteam.example', FIXTURE_PASSWORD);

      const clearedUpdateMock = prisma.userAccount.update as jest.Mock<
        Promise<unknown>,
        [
          {
            data: {
              failedAttempts: number;
              lockedUntil: Date | null;
              lastLoginAt: Date;
            };
          }?,
        ]
      >;
      const updateArgs = clearedUpdateMock.mock.calls[0]?.[0] as {
        data: {
          failedAttempts: number;
          lockedUntil: Date | null;
          lastLoginAt: Date;
        };
      };
      expect(updateArgs.data.failedAttempts).toBe(0);
      expect(updateArgs.data.lockedUntil).toBeNull();
      expect(updateArgs.data.lastLoginAt).toEqual(new Date(FIXED_NOW));

      expect(prisma.session.deleteMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            accountId: 'account-1',
            expiresAt: expect.objectContaining({
              lt: new Date(FIXED_NOW),
            }) as Record<string, unknown>,
          }) as Record<string, unknown>,
        }),
      );
    });

    it('refuses a locked account even when the password is correct', async () => {
      prisma.userAccount.findUnique.mockResolvedValue(
        accountFixture({ lockedUntil: new Date(FIXED_NOW + 60_000) }),
      );
      passwordService.verify.mockResolvedValue(true);

      await expect(
        service.signIn('ada@globalcloudteam.example', FIXTURE_PASSWORD),
      ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
      expect(passwordService.verify).not.toHaveBeenCalled();
    });

    it('marks isAdmin true only for a member of the administrators role', async () => {
      prisma.userAccount.findUnique.mockResolvedValueOnce(
        accountFixture({
          employee: employeeFixture([{ role: { slug: 'administrators' } }]),
        }),
      );
      passwordService.verify.mockResolvedValue(true);
      prisma.userAccount.update.mockResolvedValue(accountFixture());
      prisma.session.create.mockResolvedValue(sessionFixture());

      const adminResult = await service.signIn(
        'ada@globalcloudteam.example',
        FIXTURE_PASSWORD,
      );
      expect(adminResult.user.isAdmin).toBe(true);

      prisma.userAccount.findUnique.mockResolvedValueOnce(
        accountFixture({
          employee: employeeFixture([{ role: { slug: 'employees' } }]),
        }),
      );
      const nonAdminResult = await service.signIn(
        'ada@globalcloudteam.example',
        FIXTURE_PASSWORD,
      );
      expect(nonAdminResult.user.isAdmin).toBe(false);
    });
  });

  describe('resolveSession', () => {
    it('resolveSession returns null for an expired session', async () => {
      prisma.session.findUnique.mockResolvedValue(
        sessionFixture({ expiresAt: new Date(FIXED_NOW - 1000) }),
      );

      const result = await service.resolveSession(FIXTURE_TOKEN);

      expect(result).toBeNull();
    });

    it('resolveSession slides lastSeenAt but never past the absolute cap', async () => {
      prisma.session.findUnique.mockResolvedValueOnce(
        sessionFixture({
          createdAt: new Date(FIXED_NOW - 24 * 60 * 60 * 1000),
          expiresAt: new Date(FIXED_NOW + 1000),
        }),
      );
      prisma.session.update.mockResolvedValueOnce(sessionFixture());

      const notCapped = await service.resolveSession(FIXTURE_TOKEN);

      expect(notCapped).not.toBeNull();
      const sessionUpdateMock = prisma.session.update as jest.Mock<
        Promise<unknown>,
        [{ data: { expiresAt: Date } }?]
      >;
      const firstUpdate = sessionUpdateMock.mock.calls[0]?.[0] as {
        data: { expiresAt: Date };
      };
      expect(firstUpdate.data.expiresAt).toEqual(
        new Date(FIXED_NOW + IDLE_TTL_MS),
      );

      const almostAbsoluteCreatedAt =
        FIXED_NOW - (ABSOLUTE_TTL_MS - 60 * 60 * 1000);
      prisma.session.findUnique.mockResolvedValueOnce(
        sessionFixture({
          createdAt: new Date(almostAbsoluteCreatedAt),
          expiresAt: new Date(FIXED_NOW + 1000),
        }),
      );
      prisma.session.update.mockResolvedValueOnce(sessionFixture());

      const capped = await service.resolveSession(FIXTURE_TOKEN);

      expect(capped).not.toBeNull();
      const secondUpdate = sessionUpdateMock.mock.calls[1]?.[0] as {
        data: { expiresAt: Date };
      };
      expect(secondUpdate.data.expiresAt).toEqual(
        new Date(almostAbsoluteCreatedAt + ABSOLUTE_TTL_MS),
      );
    });

    it('resolveSession returns null when the session row was deleted concurrently', async () => {
      prisma.session.findUnique.mockResolvedValue(sessionFixture());
      prisma.session.update.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError(
          'Record to update not found.',
          {
            code: 'P2025',
            clientVersion: 'test',
          },
        ),
      );

      const result = await service.resolveSession(FIXTURE_TOKEN);

      expect(result).toBeNull();
    });
  });

  describe('signOut', () => {
    it('signOut deletes the session row', async () => {
      prisma.session.delete.mockResolvedValue(sessionFixture());

      await service.signOut(FIXTURE_TOKEN);

      expect(prisma.session.delete).toHaveBeenCalledWith({
        where: { tokenHash: FIXTURE_TOKEN_HASH },
      });
    });

    it('signOut resolves when the session row is already gone', async () => {
      prisma.session.delete.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError(
          'Record to delete does not exist.',
          {
            code: 'P2025',
            clientVersion: 'test',
          },
        ),
      );

      await expect(service.signOut(FIXTURE_TOKEN)).resolves.toBeUndefined();
    });

    it('signOut rethrows unexpected errors instead of swallowing them', async () => {
      prisma.session.delete.mockRejectedValue(new Error('connection lost'));

      await expect(service.signOut(FIXTURE_TOKEN)).rejects.toThrow(
        'connection lost',
      );
    });
  });
});
