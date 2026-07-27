import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateItemDto {
  @ApiProperty({ example: 'My first item', type: String })
  @IsString()
  @IsNotEmpty()
  name!: string;
}
