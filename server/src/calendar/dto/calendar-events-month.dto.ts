import { ApiProperty } from '@nestjs/swagger';
import { CalendarEventDayDto } from './calendar-event-day.dto';

export class CalendarEventsMonthDto {
  @ApiProperty({ type: String })
  month!: string;

  @ApiProperty({ type: CalendarEventDayDto, isArray: true })
  days!: CalendarEventDayDto[];
}
