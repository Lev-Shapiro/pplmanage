import { ApiProperty } from '@nestjs/swagger';
import { EmployeeDto } from '../../employees/dto/employee.dto';
import { LeaveTypeDto } from './leave-type.dto';

export class WhosOutEntryDto {
  @ApiProperty({ type: EmployeeDto })
  employee!: EmployeeDto;

  @ApiProperty({ type: LeaveTypeDto })
  leaveType!: LeaveTypeDto;
}
