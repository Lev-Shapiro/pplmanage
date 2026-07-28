import { ApiProperty } from '@nestjs/swagger';

export class TaskCountsDto {
  @ApiProperty({ type: Number })
  todo!: number;
}
