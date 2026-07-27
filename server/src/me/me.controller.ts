import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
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
  async getMe(): Promise<EmployeeDto> {
    return toEmployeeDto(
      await this.currentEmployeeService.findCurrentOrThrow(),
    );
  }
}
