import { DirectoryItemDto } from './dto/directory-item.dto';

interface DirectoryEmployeeRow {
  id: string;
  fullName: string;
  email: string | null;
  avatarUrl: string | null;
  hireDate: Date;
  position: { name: string } | null;
  department: { name: string } | null;
  location: { name: string } | null;
  manager: { id: string; fullName: string } | null;
}

export function toDirectoryItemDto(
  employee: DirectoryEmployeeRow,
): DirectoryItemDto {
  return {
    id: employee.id,
    fullName: employee.fullName,
    position: employee.position?.name ?? null,
    department: employee.department?.name ?? null,
    location: employee.location?.name ?? null,
    manager: employee.manager
      ? { id: employee.manager.id, fullName: employee.manager.fullName }
      : null,
    startsOn: employee.hireDate.toISOString().slice(0, 10),
    email: employee.email,
    avatarUrl: employee.avatarUrl,
  };
}
