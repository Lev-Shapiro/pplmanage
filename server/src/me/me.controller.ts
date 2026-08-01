import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '../auth/auth.service';
import { CurrentSession } from '../auth/current-session.decorator';
import { EmployeeDto } from '../employees/dto/employee.dto';
import { toEmployeeDto } from '../employees/employee.mapper';
import { CurrentEmployeeService } from './current-employee.service';

@ApiTags('me')
@Controller('me')
export class MeController {
  constructor(
    private readonly currentEmployeeService: CurrentEmployeeService,
  ) {}

  @Get()
  @ApiOkResponse({ type: EmployeeDto })
  async getMe(@CurrentSession() session: SessionUser): Promise<EmployeeDto> {
    const employee = await this.currentEmployeeService.findCurrentOrThrow(
      session.employeeId,
    );

    return toEmployeeDto(employee);
  }
}
