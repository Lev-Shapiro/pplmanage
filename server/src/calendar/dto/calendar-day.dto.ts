import { ApiProperty } from '@nestjs/swagger';

export class CalendarDayDto {
  @ApiProperty({ type: String })
  date!: string;

  @ApiProperty({ type: Number })
  dayOfMonth!: number;

  @ApiProperty({ type: String })
  weekday!: string;

  @ApiProperty({ type: Boolean })
  isWeekend!: boolean;

  @ApiProperty({ type: Boolean })
  isToday!: boolean;
}
