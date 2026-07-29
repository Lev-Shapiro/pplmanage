import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { PermissionAccess, RoleType } from '../../generated/prisma/client';

const PERMISSION_ACCESS_VALUES = Object.values(PermissionAccess);

export class RolePermissionValueDto {
  @ApiProperty({ type: String })
  @IsString()
  key!: string;

  @ApiProperty({ type: Boolean, nullable: true })
  @IsOptional()
  @IsBoolean()
  enabled!: boolean | null;

  @ApiProperty({ enum: PermissionAccess, nullable: true })
  @IsOptional()
  @IsIn(PERMISSION_ACCESS_VALUES)
  access!: PermissionAccess | null;

  @ApiProperty({ type: String, isArray: true })
  @IsArray()
  @IsString({ each: true })
  values!: string[];
}

export class RoleFieldPermissionDto {
  @ApiProperty({ type: String })
  @IsString()
  fieldId!: string;

  @ApiProperty({ enum: PermissionAccess })
  @IsIn(PERMISSION_ACCESS_VALUES)
  access!: PermissionAccess;
}

export class RoleDetailDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ enum: RoleType })
  type!: RoleType;

  @ApiProperty({ type: RolePermissionValueDto, isArray: true })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RolePermissionValueDto)
  permissions!: RolePermissionValueDto[];

  @ApiProperty({ type: RoleFieldPermissionDto, isArray: true })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RoleFieldPermissionDto)
  fieldPermissions!: RoleFieldPermissionDto[];
}
