import { ApiProperty } from '@nestjs/swagger';
import { LeaveTypeDto } from '../../time-off/dto/leave-type.dto';

export class CalendarLeaveBarDto {
  @ApiProperty({ type: String })
  leaveRequestId!: string;

  @ApiProperty({ type: LeaveTypeDto })
  leaveType!: LeaveTypeDto;

  @ApiProperty({ enum: ['PENDING', 'APPROVED'] })
  status!: 'PENDING' | 'APPROVED';

  @ApiProperty({ type: Number })
  startColumn!: number;

  @ApiProperty({ type: Number })
  span!: number;

  @ApiProperty({ type: Boolean })
  continuesBefore!: boolean;

  @ApiProperty({ type: Boolean })
  continuesAfter!: boolean;
}
