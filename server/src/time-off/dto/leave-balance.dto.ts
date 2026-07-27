import { ApiProperty } from '@nestjs/swagger';
import { LeaveTypeDto } from './leave-type.dto';

export class LeaveBalanceDto {
  @ApiProperty({ type: LeaveTypeDto })
  leaveType!: LeaveTypeDto;

  @ApiProperty({ type: Number })
  availableDays!: number;

  @ApiProperty({ type: Number })
  usedDays!: number;
}
