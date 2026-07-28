import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

const toArray = ({ value }: { value: unknown }): string[] => {
  if (Array.isArray(value)) {
    return value as string[];
  }
  if (typeof value === 'string' && value.length > 0) {
    return value.split(',');
  }
  return [];
};

const toBoolean = ({ value }: { value: unknown }): boolean | undefined =>
  value === undefined ? undefined : value === 'true' || value === true;

export class CalendarTimelineQueryDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  month?: string;

  @ApiPropertyOptional({ type: Number })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ type: Number })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  perPage?: number;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  employeeIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  positionIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  departmentIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  divisionIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  locationIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  teamIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  leaveTypeIds?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  statuses?: string[];

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  showEmptyRows?: boolean;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  showPublicHolidays?: boolean;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  showLeaveRequests?: boolean;
}
