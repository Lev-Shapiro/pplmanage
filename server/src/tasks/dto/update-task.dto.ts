import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class UpdateTaskDto {
  @ApiProperty({ type: String })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({ type: String, example: '2026-08-01' })
  @IsDateString()
  startsOn!: string;

  @ApiPropertyOptional({ type: String, example: '2026-08-05' })
  @IsOptional()
  @IsDateString()
  dueOn?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  descriptionHtml?: string;

  @ApiProperty({ type: String, format: 'uuid', isArray: true })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  assigneeIds!: string[];
}
