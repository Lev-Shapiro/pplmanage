import { ApiProperty } from '@nestjs/swagger';
import { DirectoryManagerDto } from './directory-item.dto';

export class PersonProfileManagerDto extends DirectoryManagerDto {
  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ type: String, nullable: true })
  position!: string | null;
}

export class PersonProfileReportDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  fullName!: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ type: String, nullable: true })
  position!: string | null;
}

export class PersonProfileDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  fullName!: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ type: String, nullable: true })
  email!: string | null;

  @ApiProperty({ type: String, nullable: true })
  position!: string | null;

  @ApiProperty({ type: String, nullable: true })
  department!: string | null;

  @ApiProperty({ type: String, nullable: true })
  division!: string | null;

  @ApiProperty({ type: String, nullable: true })
  location!: string | null;

  @ApiProperty({ type: String, nullable: true })
  team!: string | null;

  @ApiProperty({ type: PersonProfileManagerDto, nullable: true })
  manager!: PersonProfileManagerDto | null;

  @ApiProperty({ type: String, example: '2018-11-07' })
  startsOn!: string;

  @ApiProperty({ type: String })
  status!: string;

  @ApiProperty({ type: String, nullable: true })
  workType!: string | null;

  @ApiProperty({ type: String, nullable: true })
  jobLevel!: string | null;

  @ApiProperty({ type: PersonProfileReportDto, isArray: true })
  reports!: PersonProfileReportDto[];
}
