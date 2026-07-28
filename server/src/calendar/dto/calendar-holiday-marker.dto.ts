import { ApiProperty } from '@nestjs/swagger';

export class CalendarHolidayMarkerDto {
  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: String })
  date!: string;

  @ApiProperty({ type: Number })
  column!: number;
}
