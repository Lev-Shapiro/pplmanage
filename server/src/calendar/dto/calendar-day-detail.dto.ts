import { ApiProperty } from '@nestjs/swagger';
import { EmployeeDto } from '../../employees/dto/employee.dto';
import { CalendarAnniversaryDto } from './calendar-anniversary.dto';
import { CalendarDayEntryDto } from './calendar-day-entry.dto';

export class CalendarDayDetailDto {
  @ApiProperty({ type: String })
  date!: string;

  @ApiProperty({ type: CalendarDayEntryDto, isArray: true })
  holidaysAndEvents!: CalendarDayEntryDto[];

  @ApiProperty({ type: EmployeeDto, isArray: true })
  birthdays!: EmployeeDto[];

  @ApiProperty({ type: CalendarAnniversaryDto, isArray: true })
  anniversaries!: CalendarAnniversaryDto[];
}
