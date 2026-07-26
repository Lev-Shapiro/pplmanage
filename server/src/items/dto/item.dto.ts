import { ApiProperty } from '@nestjs/swagger';

export class ItemDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  createdAt!: Date;
}
