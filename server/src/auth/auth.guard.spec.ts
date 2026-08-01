import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from './auth.guard';
import { AuthController } from './auth.controller';
import { AuthService, SessionUser } from './auth.service';
import { SESSION_COOKIE_NAME } from './session-cookie';
import { IS_PUBLIC_KEY } from './public.decorator';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let authService: { resolveSession: jest.Mock };
  let reflector: { getAllAndOverride: jest.Mock };

  const buildContext = (
    cookies: Record<string, string>,
    handler: object = jest.fn(),
    klass: object = jest.fn(),
  ): ExecutionContext => {
    const request: { cookies: Record<string, string>; user?: SessionUser } = {
      cookies,
    };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: () => handler,
      getClass: () => klass,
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

describe('AuthGuard against the real AuthController metadata', () => {
  let guard: AuthGuard;
  let authService: { resolveSession: jest.Mock };

  beforeEach(() => {
    authService = { resolveSession: jest.fn().mockResolvedValue(null) };
    guard = new AuthGuard(
      authService as unknown as AuthService,
      new Reflector(),
    );
  });

  const buildRealContext = (handler: object): ExecutionContext => {
    const request = {
      cookies: { [SESSION_COOKIE_NAME]: 'stale-token' },
    };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: () => handler,
      getClass: () => AuthController,
    } as unknown as ExecutionContext;
  };

  it('allows POST /auth/sign-out with a stale cookie because the route is public', async () => {
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const signOutHandler = AuthController.prototype.signOut;
    const context = buildRealContext(signOutHandler);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(authService.resolveSession).not.toHaveBeenCalled();
  });

  it('carries the Public metadata on AuthController.signOut', () => {
    const realReflector = new Reflector();
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const signOutHandler = AuthController.prototype.signOut;

    const isPublic = realReflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      signOutHandler,
      AuthController,
    ]);

    expect(isPublic).toBe(true);
  });

  it('still rejects GET /auth/session with a stale cookie', async () => {
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const sessionHandler = AuthController.prototype.session;
    const context = buildRealContext(sessionHandler);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
