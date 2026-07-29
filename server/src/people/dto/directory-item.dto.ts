import { ApiProperty } from '@nestjs/swagger';

export class DirectoryManagerDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  fullName!: string;
}

export class DirectoryItemDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  fullName!: string;

  @ApiProperty({ type: String, nullable: true })
  position!: string | null;

  @ApiProperty({ type: String, nullable: true })
  department!: string | null;

  @ApiProperty({ type: String, nullable: true })
  location!: string | null;

  @ApiProperty({ type: DirectoryManagerDto, nullable: true })
  manager!: DirectoryManagerDto | null;

  @ApiProperty({ type: String, example: '2018-11-07' })
  startsOn!: string;

  @ApiProperty({ type: String, nullable: true })
  email!: string | null;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;
}
