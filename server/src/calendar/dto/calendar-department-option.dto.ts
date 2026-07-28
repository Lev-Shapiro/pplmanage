import { ApiProperty } from '@nestjs/swagger';
import { CalendarFilterOptionDto } from './calendar-filter-option.dto';

export class CalendarDepartmentOptionDto extends CalendarFilterOptionDto {
  @ApiProperty({ type: String, nullable: true })
  parentId!: string | null;
}
