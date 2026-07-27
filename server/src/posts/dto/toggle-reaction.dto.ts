import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class ToggleReactionDto {
  @ApiProperty({ type: String, example: '👍', minLength: 1, maxLength: 16 })
  @IsString()
  @Length(1, 16)
  emoji!: string;
}
