import { ApiProperty } from '@nestjs/swagger';
import { CalendarDepartmentOptionDto } from './calendar-department-option.dto';
import { CalendarFilterOptionDto } from './calendar-filter-option.dto';

export class CalendarFiltersDto {
  @ApiProperty({ type: CalendarFilterOptionDto, isArray: true })
  people!: CalendarFilterOptionDto[];

  @ApiProperty({ type: CalendarFilterOptionDto, isArray: true })
  positions!: CalendarFilterOptionDto[];

  @ApiProperty({ type: CalendarDepartmentOptionDto, isArray: true })
  departments!: CalendarDepartmentOptionDto[];

  @ApiProperty({ type: CalendarFilterOptionDto, isArray: true })
  divisions!: CalendarFilterOptionDto[];

  @ApiProperty({ type: CalendarFilterOptionDto, isArray: true })
  locations!: CalendarFilterOptionDto[];

  @ApiProperty({ type: CalendarFilterOptionDto, isArray: true })
  teams!: CalendarFilterOptionDto[];

  @ApiProperty({ type: CalendarFilterOptionDto, isArray: true })
  leaveTypes!: CalendarFilterOptionDto[];

  @ApiProperty({ type: CalendarFilterOptionDto, isArray: true })
  statuses!: CalendarFilterOptionDto[];
}
