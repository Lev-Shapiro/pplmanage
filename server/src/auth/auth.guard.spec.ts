import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from './auth.guard';
import { AuthService, SessionUser } from './auth.service';
import { SESSION_COOKIE_NAME } from './session-cookie';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let authService: { resolveSession: jest.Mock };
  let reflector: { getAllAndOverride: jest.Mock };

  const buildContext = (cookies: Record<string, string>): ExecutionContext => {
    const request: { cookies: Record<string, string>; user?: SessionUser } = {
      cookies,
    };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: () => jest.fn(),
      getClass: () => jest.fn(),
    } as unknown as ExecutionContext;
  };

  beforeEach(() => {
    authService = { resolveSession: jest.fn() };
    reflector = { getAllAndOverride: jest.fn() };
    guard = new AuthGuard(
      authService as unknown as AuthService,
      reflector as unknown as Reflector,
    );
  });

  it('allows a public route with no cookie', async () => {
    reflector.getAllAndOverride.mockReturnValue(true);
    const context = buildContext({});

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(authService.resolveSession).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedException when the cookie is missing', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    const context = buildContext({});

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('returns true and attaches the user when the cookie resolves', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    const user: SessionUser = {
      employeeId: 'employee-1',
      accountId: 'account-1',
      email: 'lev@example.com',
      fullName: 'Lev Shapiro',
      isAdmin: false,
    };
    authService.resolveSession.mockResolvedValue(user);

    const request: { cookies: Record<string, string>; user?: SessionUser } = {
      cookies: { [SESSION_COOKIE_NAME]: 'valid-token' },
    };
    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: () => jest.fn(),
      getClass: () => jest.fn(),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual(user);
  });
});
