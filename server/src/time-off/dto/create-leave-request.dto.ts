import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateLeaveRequestDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  leaveTypeId!: string;

  @ApiProperty({ type: String, example: '2026-08-01' })
  @IsDateString()
  startDate!: string;

  @ApiProperty({ type: String, example: '2026-08-05' })
  @IsDateString()
  endDate!: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  comment?: string;
}
