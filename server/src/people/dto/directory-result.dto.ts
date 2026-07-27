import { ApiProperty } from '@nestjs/swagger';
import { DirectoryItemDto } from './directory-item.dto';

export class DirectoryResultDto {
  @ApiProperty({ type: DirectoryItemDto, isArray: true })
  items!: DirectoryItemDto[];

  @ApiProperty({ type: Number })
  total!: number;

  @ApiProperty({ type: Number })
  page!: number;

  @ApiProperty({ type: Number })
  perPage!: number;
}
