import { ApiProperty } from '@nestjs/swagger';

export class LeaveTypeDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  slug!: string;

  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: String })
  icon!: string;

  @ApiProperty({ type: String })
  color!: string;

  @ApiProperty({ enum: ['AVAILABLE', 'USED'] })
  display!: 'AVAILABLE' | 'USED';
}
