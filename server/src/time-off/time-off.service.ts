import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { toEmployeeDto } from '../employees/employee.mapper';
import { CurrentEmployeeService } from '../me/current-employee.service';
import { PrismaService } from '../shared/database/prisma.service';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { LeaveBalanceDto } from './dto/leave-balance.dto';
import { LeaveRequestDto } from './dto/leave-request.dto';
import { WhosOutEntryDto } from './dto/whos-out-entry.dto';
import { toLeaveTypeDto } from './leave-type.mapper';

@Injectable()
export class TimeOffService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly currentEmployeeService: CurrentEmployeeService,
  ) {}

  async whosOut(date?: string): Promise<WhosOutEntryDto[]> {
    const target = date ? this.toUtcDate(date) : this.todayUtc();

    const requests = await this.prisma.leaveRequest.findMany({
      where: {
        status: 'APPROVED',
        startDate: { lte: target },
        endDate: { gte: target },
      },
      include: { employee: { include: { position: true } }, leaveType: true },
    });

    return requests.map((request) => ({
      employee: toEmployeeDto(request.employee),
      leaveType: toLeaveTypeDto(request.leaveType),
    }));
  }

  async balances(employeeId: string): Promise<LeaveBalanceDto[]> {
    const employee =
      await this.currentEmployeeService.findCurrentOrThrow(employeeId);
    const leaveTypes = await this.prisma.leaveType.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    const balances = await this.prisma.leaveBalance.findMany({
      where: { employeeId: employee.id },
    });

    return leaveTypes.map((leaveType) => {
      const balance = balances.find(
        (entry) => entry.leaveTypeId === leaveType.id,
      );
      return {
        leaveType: toLeaveTypeDto(leaveType),
        availableDays: balance ? Number(balance.availableDays) : 0,
        usedDays: balance ? Number(balance.usedDays) : 0,
      };
    });
  }

  async createRequest(
    employeeId: string,
    dto: CreateLeaveRequestDto,
  ): Promise<LeaveRequestDto> {
    const startDate = this.toUtcDate(dto.startDate);
    const endDate = this.toUtcDate(dto.endDate);
    if (endDate.getTime() < startDate.getTime()) {
      throw new BadRequestException(
        'endDate must not be earlier than startDate',
      );
    }

    const leaveType = await this.prisma.leaveType.findUnique({
      where: { id: dto.leaveTypeId },
    });
    if (!leaveType) {
      throw new NotFoundException(`Leave type ${dto.leaveTypeId} not found`);
    }

    const employee =
      await this.currentEmployeeService.findCurrentOrThrow(employeeId);
    const request = await this.prisma.leaveRequest.create({
      data: {
        employeeId: employee.id,
        leaveTypeId: leaveType.id,
        startDate,
        endDate,
        comment: dto.comment ?? null,
      },
    });

    await this.deductLeaveBalance(
      employee.id,
      leaveType.id,
      startDate,
      endDate,
    );

    return {
      id: request.id,
      leaveType: toLeaveTypeDto(leaveType),
      startDate: this.formatUtcDate(request.startDate),
      endDate: this.formatUtcDate(request.endDate),
      status: request.status,
    };
  }

  private async deductLeaveBalance(
    employeeId: string,
    leaveTypeId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<void> {
    const balance = await this.prisma.leaveBalance.findUnique({
      where: { employeeId_leaveTypeId: { employeeId, leaveTypeId } },
    });
    if (!balance) {
      return;
    }

    const businessDays = await this.countBusinessDays(startDate, endDate);

    await this.prisma.leaveBalance.update({
      where: { id: balance.id },
      data: {
        availableDays: Number(balance.availableDays) - businessDays,
        usedDays: Number(balance.usedDays) + businessDays,
      },
    });
  }

  private async countBusinessDays(
    startDate: Date,
    endDate: Date,
  ): Promise<number> {
    const holidays = await this.prisma.publicHoliday.findMany({
      where: {
        country: 'Ukraine',
        date: { gte: startDate, lte: endDate },
      },
    });
    const holidayDates = new Set(
      holidays
        .filter((holiday) => holiday.country === 'Ukraine')
        .map((holiday) => this.formatUtcDate(holiday.date)),
    );

    let businessDays = 0;
    for (
      let time = startDate.getTime();
      time <= endDate.getTime();
      time += 24 * 60 * 60 * 1000
    ) {
      const date = new Date(time);
      const weekdayIndex = date.getUTCDay();
      const isWeekend = weekdayIndex === 0 || weekdayIndex === 6;
      const isHoliday = holidayDates.has(this.formatUtcDate(date));
      if (!isWeekend && !isHoliday) {
        businessDays += 1;
      }
    }

    return businessDays;
  }

  private toUtcDate(value: string): Date {
    return new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  }

  private todayUtc(): Date {
    const now = new Date();
    return new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
  }

  private formatUtcDate(date: Date): string {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
