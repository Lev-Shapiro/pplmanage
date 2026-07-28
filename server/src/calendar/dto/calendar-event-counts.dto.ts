import { ApiProperty } from '@nestjs/swagger';

export class CalendarEventCountsDto {
  @ApiProperty({ type: Number })
  birthdays!: number;

  @ApiProperty({ type: Number })
  anniversaries!: number;

  @ApiProperty({ type: Number })
  holidays!: number;

  @ApiProperty({ type: Number })
  events!: number;
}
