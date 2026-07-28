import { ApiProperty } from '@nestjs/swagger';
import { EmployeeDto } from '../../employees/dto/employee.dto';
import { TaskActivityDto } from './task-activity.dto';
import { TaskDto } from './task.dto';

export class TaskDetailDto extends TaskDto {
  @ApiProperty({ type: String, nullable: true })
  descriptionHtml!: string | null;

  @ApiProperty({ type: EmployeeDto, nullable: true })
  completedBy!: EmployeeDto | null;

  @ApiProperty({ type: EmployeeDto, nullable: true })
  associatedTo!: EmployeeDto | null;

  @ApiProperty({ type: TaskActivityDto, isArray: true })
  activity!: TaskActivityDto[];
}
