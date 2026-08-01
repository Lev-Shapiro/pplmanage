import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AdminGuard } from './admin.guard';
import { SessionUser } from './auth.service';

describe('AdminGuard', () => {
  let guard: AdminGuard;
  let reflector: { getAllAndOverride: jest.Mock };

  const buildContext = (
    user: SessionUser | undefined,
    handler: object = jest.fn(),
    klass: object = jest.fn(),
  ): ExecutionContext => {
    const request: { user?: SessionUser } = { user };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: () => handler,
      getClass: () => klass,
    } as unknown as ExecutionContext;
  };

  beforeEach(() => {
    reflector = { getAllAndOverride: jest.fn() };
    guard = new AdminGuard(reflector as unknown as Reflector);
  });

  it('allows a session whose employee belongs to the administrators role', async () => {
    reflector.getAllAndOverride.mockReturnValue(true);
    const user: SessionUser = {
      employeeId: 'employee-1',
      accountId: 'account-1',
      email: 'lev@example.com',
      fullName: 'Lev Shapiro',
      isAdmin: true,
    };
    const context = buildContext(user);

    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('throws ForbiddenException for a session without that role', async () => {
    reflector.getAllAndOverride.mockReturnValue(true);
    const user: SessionUser = {
      employeeId: 'employee-2',
      accountId: 'account-1',
      email: 'no-admin@example.com',
      fullName: 'No Admin',
      isAdmin: false,
    };
    const context = buildContext(user);

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('throws ForbiddenException when the employee was removed from the role', async () => {
    reflector.getAllAndOverride.mockReturnValue(true);
    const staleUser = {
      employeeId: 'employee-3',
      accountId: 'account-1',
      email: 'removed-admin@example.com',
      fullName: 'Removed Admin',
      isAdmin: false,
    } as SessionUser;
    const context = buildContext(staleUser);

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('allows a route without the RequireAdmin metadata regardless of isAdmin', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    const user: SessionUser = {
      employeeId: 'employee-4',
      accountId: 'account-1',
      email: 'no-admin@example.com',
      fullName: 'No Admin',
      isAdmin: false,
    };
    const context = buildContext(user);

    await expect(guard.canActivate(context)).resolves.toBe(true);
  });
});
