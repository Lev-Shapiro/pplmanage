import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import type { SessionUser } from './auth.service';
import { AuthGuard } from './auth.guard';
import { CurrentSession } from './current-session.decorator';
import { Public } from './public.decorator';
import { SignInDto } from './dto/sign-in.dto';
import { SessionUserDto } from './dto/session-user.dto';
import { SESSION_COOKIE_NAME, sessionCookieOptions } from './session-cookie';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('sign-in')
  @ApiOkResponse({ type: SessionUserDto })
  async signIn(
    @Body() signInDto: SignInDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionUser> {
    const { token, user } = await this.authService.signIn(
      signInDto.email,
      signInDto.password,
      request.headers['user-agent'],
    );

    response.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions());

    return user;
  }

  @UseGuards(AuthGuard)
  @Post('sign-out')
  @ApiOkResponse()
  async signOut(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const token = (request.cookies as Record<string, string> | undefined)?.[
      SESSION_COOKIE_NAME
    ];

    if (token) {
      await this.authService.signOut(token);
    }

    response.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions());
  }

  @UseGuards(AuthGuard)
  @Get('session')
  @ApiOkResponse({ type: SessionUserDto })
  session(@CurrentSession() user: SessionUser): SessionUser {
    return user;
  }
}
