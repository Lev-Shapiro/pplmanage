import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../shared/database/prisma.service';

@Injectable()
export class CurrentEmployeeService {
  constructor(private readonly prisma: PrismaService) {}

  async findCurrentOrThrow(employeeId: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id: employeeId },
      include: { position: true },
    });
    if (!employee) {
      throw new NotFoundException('Current employee not found');
    }
    return employee;
  }

  async findDemoEmployeeOrThrow() {
    const employee = await this.prisma.employee.findFirst({
      where: { isCurrentUser: true },
      include: { position: true },
    });
    if (!employee) {
      throw new NotFoundException('Current employee not found');
    }
    return employee;
  }
}
