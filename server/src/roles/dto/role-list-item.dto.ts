import { ApiProperty } from '@nestjs/swagger';
import { RoleType } from '../../generated/prisma/client';

export class RoleListItemDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ enum: RoleType })
  type!: RoleType;

  @ApiProperty({ type: Number })
  memberCount!: number;
}
