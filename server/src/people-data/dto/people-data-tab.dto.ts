import { ApiProperty } from '@nestjs/swagger';
import { PeopleFieldType } from '../../generated/prisma/client';

export class PeopleFieldDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ enum: PeopleFieldType })
  type!: PeopleFieldType;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: String, isArray: true })
  options!: string[];

  @ApiProperty({ type: Boolean })
  isSystem!: boolean;

  @ApiProperty({ type: Boolean })
  isRequired!: boolean;

  @ApiProperty({ type: Boolean })
  isEnabled!: boolean;

  @ApiProperty({ type: Number })
  order!: number;
}

export class PeopleFieldGroupDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  slug!: string;

  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: Number })
  order!: number;

  @ApiProperty({ type: Boolean })
  isSystem!: boolean;

  @ApiProperty({ type: Boolean })
  supportsHistory!: boolean;

  @ApiProperty({ type: PeopleFieldDto, isArray: true })
  fields!: PeopleFieldDto[];
}

export class SummaryChipDto {
  @ApiProperty({ type: String })
  fieldId!: string;

  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: Number })
  order!: number;
}

export class PeopleDataTabDto {
  @ApiProperty({ type: PeopleFieldGroupDto, isArray: true })
  groups!: PeopleFieldGroupDto[];

  @ApiProperty({ type: SummaryChipDto, isArray: true })
  summary!: SummaryChipDto[];

  @ApiProperty({ type: Number })
  totalFields!: number;

  @ApiProperty({ type: Number })
  totalTables!: number;
}
