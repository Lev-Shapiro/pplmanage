import { ApiProperty } from '@nestjs/swagger';

export class CalendarFilterOptionDto {
  @ApiProperty({ type: String })
  value!: string;

  @ApiProperty({ type: String })
  label!: string;
}
