import { EmployeeDto } from './dto/employee.dto';

interface EmployeeRow {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  position?: { name: string } | null;
}

export function toEmployeeDto(employee: EmployeeRow): EmployeeDto {
  return {
    id: employee.id,
    fullName: employee.fullName,
    jobTitle: employee.position?.name ?? '',
    avatarUrl: employee.avatarUrl,
  };
}
