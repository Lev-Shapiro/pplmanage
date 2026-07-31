import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, ValidateNested } from 'class-validator';
import {
  RoleFieldPermissionDto,
  RolePermissionValueDto,
} from './role-detail.dto';

export class SavePermissionsDto {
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
