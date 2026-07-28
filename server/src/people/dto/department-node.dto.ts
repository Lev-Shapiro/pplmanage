import { ApiProperty } from '@nestjs/swagger';

export class DepartmentNodeDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String, nullable: true })
  parentId!: string | null;

  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  headName!: string | null;

  @ApiProperty({ type: Number })
  directHeadcount!: number;

  @ApiProperty({ type: Number })
  descendantHeadcount!: number;
}
