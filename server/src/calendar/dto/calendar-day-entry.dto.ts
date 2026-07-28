import { ApiProperty } from '@nestjs/swagger';

export class CalendarDayEntryDto {
  @ApiProperty({ enum: ['HOLIDAY', 'EVENT'] })
  kind!: 'HOLIDAY' | 'EVENT';

  @ApiProperty({ type: String })
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  country!: string | null;

  @ApiProperty({ type: Boolean })
  allDay!: boolean;
}
