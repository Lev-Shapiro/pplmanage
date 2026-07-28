import { Injectable } from '@nestjs/common';
import { PrismaService } from '../shared/database/prisma.service';
import { AnniversaryDto } from './dto/anniversary.dto';
import { EmployeeDto } from './dto/employee.dto';
import { toEmployeeDto } from './employee.mapper';

@Injectable()
export class EmployeesService {
  constructor(private readonly prisma: PrismaService) {}

  async search(search?: string): Promise<EmployeeDto[]> {
    const employees = await this.prisma.employee.findMany({
      where: { fullName: { contains: search ?? '', mode: 'insensitive' } },
      include: { position: true },
      orderBy: { fullName: 'asc' },
      take: 20,
    });
    return employees.map(toEmployeeDto);
  }

  async anniversaries(): Promise<AnniversaryDto[]> {
    const now = new Date();
    const currentYear = now.getUTCFullYear();
    const currentMonth = now.getUTCMonth();

    const employees = await this.prisma.employee.findMany({
      include: { position: true },
      orderBy: { fullName: 'asc' },
    });

    return employees
      .filter(
        (employee) =>
          employee.hireDate.getUTCMonth() === currentMonth &&
          employee.hireDate.getUTCFullYear() < currentYear,
      )
      .map((employee) => ({
        employee: toEmployeeDto(employee),
        years: currentYear - employee.hireDate.getUTCFullYear(),
        date: this.anniversaryDate(employee.hireDate, currentYear),
      }));
  }

  private anniversaryDate(hireDate: Date, year: number): string {
    const month = String(hireDate.getUTCMonth() + 1).padStart(2, '0');
    const day = String(hireDate.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
