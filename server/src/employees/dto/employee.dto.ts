import { ApiProperty } from '@nestjs/swagger';

export class EmployeeDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  fullName!: string;

  @ApiProperty({ type: String })
  jobTitle!: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;
}
