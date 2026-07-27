import { ApiProperty } from '@nestjs/swagger';
import { LeaveTypeDto } from './leave-type.dto';

export class LeaveRequestDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: LeaveTypeDto })
  leaveType!: LeaveTypeDto;

  @ApiProperty({ type: String, example: '2026-08-01' })
  startDate!: string;

  @ApiProperty({ type: String, example: '2026-08-05' })
  endDate!: string;

  @ApiProperty({ enum: ['PENDING', 'APPROVED', 'DECLINED'] })
  status!: 'PENDING' | 'APPROVED' | 'DECLINED';
}
