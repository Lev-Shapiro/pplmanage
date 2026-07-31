import { ApiProperty } from '@nestjs/swagger';
import type { PermissionKind } from '../permission-catalog';

export class PermissionCatalogItemDto {
  @ApiProperty({ type: String })
  key!: string;

  @ApiProperty({ enum: ['toggle', 'access', 'multiSelect'] })
  kind!: PermissionKind;

  @ApiProperty({
    type: () => PermissionCatalogItemDto,
    isArray: true,
    required: false,
  })
  children?: PermissionCatalogItemDto[];

  @ApiProperty({ type: String, isArray: true, required: false })
  options?: string[];
}

export class PermissionCatalogGroupDto {
  @ApiProperty({ type: String })
  key!: string;

  @ApiProperty({ type: Boolean })
  hasHeading!: boolean;

  @ApiProperty({ type: PermissionCatalogItemDto, isArray: true })
  items!: PermissionCatalogItemDto[];
}

export class PermissionCatalogSectionDto {
  @ApiProperty({ type: String })
  key!: string;

  @ApiProperty({ type: PermissionCatalogGroupDto, isArray: true })
  groups!: PermissionCatalogGroupDto[];
}

export class EmployeePermissionSectionDto {
  @ApiProperty({ type: String })
  key!: string;

  @ApiProperty({ enum: ['PERSONAL', 'WORK', 'COMPENSATION'], nullable: true })
  tab!: 'PERSONAL' | 'WORK' | 'COMPENSATION' | null;

  @ApiProperty({ type: PermissionCatalogItemDto, isArray: true })
  items!: PermissionCatalogItemDto[];
}

export class PermissionCatalogDto {
  @ApiProperty({ type: PermissionCatalogSectionDto, isArray: true })
  company!: PermissionCatalogSectionDto[];

  @ApiProperty({ type: EmployeePermissionSectionDto, isArray: true })
  employee!: EmployeePermissionSectionDto[];
}
