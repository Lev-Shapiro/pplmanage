import { ApiProperty } from '@nestjs/swagger';
import { EmployeeDto } from '../../employees/dto/employee.dto';
import { ReactionSummaryDto } from './reaction-summary.dto';

export class PostDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  title!: string;

  @ApiProperty({ type: String })
  bodyHtml!: string;

  @ApiProperty({ type: Date })
  publishedAt!: Date;

  @ApiProperty({ type: EmployeeDto })
  author!: EmployeeDto;

  @ApiProperty({ type: ReactionSummaryDto, isArray: true })
  reactions!: ReactionSummaryDto[];
}
