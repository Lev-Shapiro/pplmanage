import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { SessionUser } from '../auth/auth.service';
import { CurrentSession } from '../auth/current-session.decorator';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { LeaveBalanceDto } from './dto/leave-balance.dto';
import { LeaveRequestDto } from './dto/leave-request.dto';
import { WhosOutEntryDto } from './dto/whos-out-entry.dto';
import { TimeOffService } from './time-off.service';

@ApiTags('time-off')
@Controller('time-off')
export class TimeOffController {
  constructor(private readonly timeOffService: TimeOffService) {}

  @Get('whos-out')
  @ApiQuery({ name: 'date', type: String, required: false })
  @ApiOkResponse({ type: WhosOutEntryDto, isArray: true })
  whosOut(@Query('date') date?: string) {
    return this.timeOffService.whosOut(date);
  }

  @Get('balances')
  @ApiOkResponse({ type: LeaveBalanceDto, isArray: true })
  balances(@CurrentSession() session: SessionUser) {
    return this.timeOffService.balances(session.employeeId);
  }

  @Post('requests')
  @ApiBody({ type: CreateLeaveRequestDto })
  @ApiCreatedResponse({ type: LeaveRequestDto })
  createRequest(
    @CurrentSession() session: SessionUser,
    @Body() dto: CreateLeaveRequestDto,
  ) {
    return this.timeOffService.createRequest(session.employeeId, dto);
  }
}
