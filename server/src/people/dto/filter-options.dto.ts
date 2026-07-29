import { ApiProperty } from '@nestjs/swagger';

export class DepartmentOptionDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  parentId!: string | null;

  @ApiProperty({ type: Number })
  sortOrder!: number;
}

export class FilterOptionsDto {
  @ApiProperty({ type: String, isArray: true })
  positions!: string[];

  @ApiProperty({ type: DepartmentOptionDto, isArray: true })
  departments!: DepartmentOptionDto[];

  @ApiProperty({ type: String, isArray: true })
  departmentLevels!: string[];

  @ApiProperty({ type: String, isArray: true })
  divisions!: string[];

  @ApiProperty({ type: String, isArray: true })
  locations!: string[];

  @ApiProperty({ type: String, isArray: true })
  workTypes!: string[];

  @ApiProperty({ type: String, isArray: true })
  jobLevels!: string[];

  @ApiProperty({ type: String, isArray: true })
  statuses!: string[];

  @ApiProperty({ type: String, isArray: true })
  managers!: string[];

  @ApiProperty({ type: String, isArray: true })
  teams!: string[];
}
