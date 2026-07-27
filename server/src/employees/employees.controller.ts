import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AnniversaryDto } from './dto/anniversary.dto';
import { EmployeeDto } from './dto/employee.dto';
import { EmployeesService } from './employees.service';

@ApiTags('employees')
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get('anniversaries')
  @ApiOkResponse({ type: AnniversaryDto, isArray: true })
  anniversaries() {
    return this.employeesService.anniversaries();
  }

  @Get()
  @ApiQuery({ name: 'search', type: String, required: false })
  @ApiOkResponse({ type: EmployeeDto, isArray: true })
  findAll(@Query('search') search?: string) {
    return this.employeesService.search(search);
  }
}
