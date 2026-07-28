import { ApiProperty } from '@nestjs/swagger';
import { CalendarDayDto } from './calendar-day.dto';
import { CalendarRowDto } from './calendar-row.dto';

export class CalendarTimelineDto {
  @ApiProperty({ type: String })
  month!: string;

  @ApiProperty({ type: CalendarDayDto, isArray: true })
  days!: CalendarDayDto[];

  @ApiProperty({ type: CalendarRowDto, isArray: true })
  rows!: CalendarRowDto[];

  @ApiProperty({ type: Number })
  total!: number;

  @ApiProperty({ type: Number })
  page!: number;

  @ApiProperty({ type: Number })
  perPage!: number;
}
