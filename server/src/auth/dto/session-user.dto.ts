import { ApiProperty } from '@nestjs/swagger';

export class SessionUserDto {
  @ApiProperty({ type: String })
  employeeId!: string;

  @ApiProperty({ type: String })
  accountId!: string;

  @ApiProperty({ type: String })
  email!: string;

  @ApiProperty({ type: String })
  fullName!: string;

  @ApiProperty({ type: Boolean })
  isAdmin!: boolean;
}
