import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { PeopleFieldTab } from '../../generated/prisma/client';

const PEOPLE_FIELD_TABS = Object.values(PeopleFieldTab);

export class CreatePeopleFieldGroupDto {
  @ApiProperty({ enum: PeopleFieldTab })
  @IsIn(PEOPLE_FIELD_TABS)
  tab!: PeopleFieldTab;

  @ApiProperty({ type: String })
  @IsString()
  name!: string;
}

export class UpdatePeopleFieldGroupDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ type: Number })
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;
}
