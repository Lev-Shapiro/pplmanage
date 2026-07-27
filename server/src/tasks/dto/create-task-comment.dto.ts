import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateTaskCommentDto {
  @ApiProperty({ type: String })
  @IsString()
  @IsNotEmpty()
  body!: string;
}
