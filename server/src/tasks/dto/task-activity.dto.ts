import { ApiProperty } from '@nestjs/swagger';
import { EmployeeDto } from '../../employees/dto/employee.dto';

export class TaskActivityDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ enum: ['CREATED', 'COMPLETED', 'REOPENED', 'COMMENTED'] })
  kind!: 'CREATED' | 'COMPLETED' | 'REOPENED' | 'COMMENTED';

  @ApiProperty({ type: EmployeeDto, nullable: true })
  actor!: EmployeeDto | null;

  @ApiProperty({ type: String, nullable: true })
  commentBodyHtml!: string | null;

  @ApiProperty({ type: String })
  createdAt!: string;
}
