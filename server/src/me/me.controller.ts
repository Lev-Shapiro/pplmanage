import { Controller, Get, Req } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthService } from '../auth/auth.service';
import { SESSION_COOKIE_NAME } from '../auth/session-cookie';
import { EmployeeDto } from '../employees/dto/employee.dto';
import { toEmployeeDto } from '../employees/employee.mapper';
import { CurrentEmployeeService } from './current-employee.service';

@ApiTags('me')
@Controller('me')
export class MeController {
  constructor(
    private readonly currentEmployeeService: CurrentEmployeeService,
    private readonly authService: AuthService,
  ) {}

  @Get()
  @ApiOkResponse({ type: EmployeeDto })
  async getMe(@Req() request: Request): Promise<EmployeeDto> {
    const token = (request.cookies as Record<string, string> | undefined)?.[
      SESSION_COOKIE_NAME
    ];

    const session = token ? await this.authService.resolveSession(token) : null;

    const employee = session
      ? await this.currentEmployeeService.findCurrentOrThrow(session.employeeId)
      : await this.currentEmployeeService.findDemoEmployeeOrThrow();

    return toEmployeeDto(employee);
  }
}
