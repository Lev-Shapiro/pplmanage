import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { SessionUser } from './auth.service';
import { REQUIRE_ADMIN_KEY } from './require-admin.decorator';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): Promise<boolean> {
    const requiresAdmin = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_ADMIN_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiresAdmin) {
      return Promise.resolve(true);
    }

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: SessionUser }>();

    if (!request.user?.isAdmin) {
      return Promise.reject(new ForbiddenException());
    }

    return Promise.resolve(true);
  }
}
