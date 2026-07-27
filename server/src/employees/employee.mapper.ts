import { EmployeeDto } from './dto/employee.dto';

interface EmployeeRow {
  id: string;
  fullName: string;
  jobTitle: string;
  avatarUrl: string | null;
}

export function toEmployeeDto(employee: EmployeeRow): EmployeeDto {
  return {
    id: employee.id,
    fullName: employee.fullName,
    jobTitle: employee.jobTitle,
    avatarUrl: employee.avatarUrl,
  };
}
