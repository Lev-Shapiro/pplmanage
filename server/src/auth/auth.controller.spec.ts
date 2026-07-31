import { Test, TestingModule } from '@nestjs/testing';
import type { Request, Response } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SESSION_COOKIE_NAME } from './session-cookie';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: { signOut: jest.Mock };

  beforeEach(async () => {
    authService = {
      signOut: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get(AuthController);
  });

  describe('signOut', () => {
    it('signs out and clears the session cookie when a stale token cookie is present', async () => {
      const request = {
        cookies: { [SESSION_COOKIE_NAME]: 'stale-token' },
      } as unknown as Request;
      const clearCookie = jest.fn();
      const response = {
        cookie: jest.fn(),
        clearCookie,
      } as unknown as Response;

      await controller.signOut(request, response);

      expect(authService.signOut).toHaveBeenCalledWith('stale-token');
      expect(clearCookie).toHaveBeenCalledWith(
        SESSION_COOKIE_NAME,
        expect.anything(),
      );
    });

    it('clears the session cookie even when no cookie is present', async () => {
      const request = { cookies: {} } as unknown as Request;
      const clearCookie = jest.fn();
      const response = {
        cookie: jest.fn(),
        clearCookie,
      } as unknown as Response;

      await controller.signOut(request, response);

      expect(authService.signOut).not.toHaveBeenCalled();
      expect(clearCookie).toHaveBeenCalledWith(
        SESSION_COOKIE_NAME,
        expect.anything(),
      );
    });
  });
});
