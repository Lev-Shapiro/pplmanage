import { ApiProperty } from '@nestjs/swagger';

export class CompanyLinkDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  label!: string;

  @ApiProperty({ type: String })
  url!: string;
}
