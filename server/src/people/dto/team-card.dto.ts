import { ApiProperty } from '@nestjs/swagger';

export class TeamLeadDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  fullName!: string;

  @ApiProperty({ type: String, nullable: true })
  position!: string | null;
}

export class TeamMemberDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  fullName!: string;

  @ApiProperty({ type: String, nullable: true })
  position!: string | null;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;
}

export class TeamCardDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: TeamLeadDto, nullable: true })
  lead!: TeamLeadDto | null;

  @ApiProperty({ type: Number })
  memberCount!: number;

  @ApiProperty({ type: TeamMemberDto, isArray: true })
  members!: TeamMemberDto[];
}
