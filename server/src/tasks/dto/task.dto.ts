import { ApiProperty } from '@nestjs/swagger';
import { EmployeeDto } from '../../employees/dto/employee.dto';

export class TaskDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  descriptionText!: string | null;

  @ApiProperty({ enum: ['TASK', 'WORKFLOW'] })
  type!: 'TASK' | 'WORKFLOW';

  @ApiProperty({ type: String, example: '2026-07-24' })
  startsOn!: string;

  @ApiProperty({ type: String, example: '2026-07-31', nullable: true })
  dueOn!: string | null;

  @ApiProperty({ type: Number })
  commentCount!: number;

  @ApiProperty({ type: String, nullable: true })
  completedAt!: string | null;

  @ApiProperty({ type: EmployeeDto })
  assignee!: EmployeeDto;
}
