import { ApiProperty } from '@nestjs/swagger';

export class ReactionSummaryDto {
  @ApiProperty({ type: String })
  emoji!: string;

  @ApiProperty({ type: Number })
  count!: number;

  @ApiProperty({ type: Boolean })
  reactedByMe!: boolean;
}
