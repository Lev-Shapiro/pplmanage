import { ApiProperty } from '@nestjs/swagger';
import { EmployeeDto } from '../../employees/dto/employee.dto';
import { CalendarHolidayMarkerDto } from './calendar-holiday-marker.dto';
import { CalendarLeaveBarDto } from './calendar-leave-bar.dto';

export class CalendarRowDto {
  @ApiProperty({ type: EmployeeDto })
  employee!: EmployeeDto;

  @ApiProperty({ type: CalendarLeaveBarDto, isArray: true })
  leaveBars!: CalendarLeaveBarDto[];

  @ApiProperty({ type: CalendarHolidayMarkerDto, isArray: true })
  holidays!: CalendarHolidayMarkerDto[];
}
