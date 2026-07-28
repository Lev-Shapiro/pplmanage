import { ApiProperty } from '@nestjs/swagger';
import { CalendarEventCountsDto } from './calendar-event-counts.dto';

export class CalendarEventDayDto {
  @ApiProperty({ type: String })
  date!: string;

  @ApiProperty({ type: Boolean })
  isCurrentMonth!: boolean;

  @ApiProperty({ type: Boolean })
  isToday!: boolean;

  @ApiProperty({ type: CalendarEventCountsDto })
  counts!: CalendarEventCountsDto;
}
