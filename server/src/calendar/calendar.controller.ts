import { Controller, Get, Header, Query } from '@nestjs/common';
import { ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '../auth/auth.service';
import { CurrentSession } from '../auth/current-session.decorator';
import { CalendarEventsService } from './calendar-events.service';
import { CalendarFiltersService } from './calendar-filters.service';
import { CalendarIcalService } from './calendar-ical.service';
import { CalendarService } from './calendar.service';
import { CalendarDayDetailDto } from './dto/calendar-day-detail.dto';
import { CalendarEventsMonthDto } from './dto/calendar-events-month.dto';
import { CalendarFiltersDto } from './dto/calendar-filters.dto';
import { CalendarTimelineDto } from './dto/calendar-timeline.dto';
import { CalendarTimelineQueryDto } from './dto/calendar-timeline-query.dto';

@ApiTags('calendar')
@Controller('calendar')
export class CalendarController {
  constructor(
    private readonly calendarService: CalendarService,
    private readonly eventsService: CalendarEventsService,
    private readonly filtersService: CalendarFiltersService,
    private readonly icalService: CalendarIcalService,
  ) {}

  @Get('timeline')
  @ApiQuery({ name: 'month', type: String, required: false })
  @ApiQuery({ name: 'page', type: Number, required: false })
  @ApiQuery({ name: 'perPage', type: Number, required: false })
  @ApiQuery({ name: 'q', type: String, required: false })
  @ApiQuery({
    name: 'employeeIds',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({
    name: 'positionIds',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({
    name: 'departmentIds',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({
    name: 'divisionIds',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({
    name: 'locationIds',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({ name: 'teamIds', type: String, isArray: true, required: false })
  @ApiQuery({
    name: 'leaveTypeIds',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({ name: 'statuses', type: String, isArray: true, required: false })
  @ApiQuery({ name: 'showEmptyRows', type: Boolean, required: false })
  @ApiQuery({ name: 'showPublicHolidays', type: Boolean, required: false })
  @ApiQuery({ name: 'showLeaveRequests', type: Boolean, required: false })
  @ApiOkResponse({ type: CalendarTimelineDto })
  timeline(@Query() query: CalendarTimelineQueryDto) {
    return this.calendarService.timeline(query);
  }

  @Get('events')
  @ApiQuery({ name: 'month', type: String, required: false })
  @ApiQuery({ name: 'type', type: String, required: false })
  @ApiQuery({ name: 'teamIds', type: String, isArray: true, required: false })
  @ApiQuery({
    name: 'positionIds',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({
    name: 'departmentIds',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({
    name: 'divisionIds',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({
    name: 'locationIds',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiOkResponse({ type: CalendarEventsMonthDto })
  events(
    @Query('month') month?: string,
    @Query('type') type?: string,
    @Query('teamIds') teamIds?: string[],
    @Query('positionIds') positionIds?: string[],
    @Query('departmentIds') departmentIds?: string[],
    @Query('divisionIds') divisionIds?: string[],
    @Query('locationIds') locationIds?: string[],
  ) {
    return this.eventsService.month(month, {
      type: type as never,
      teamIds,
      positionIds,
      departmentIds,
      divisionIds,
      locationIds,
    });
  }

  @Get('events/day')
  @ApiQuery({ name: 'date', type: String, required: true })
  @ApiOkResponse({ type: CalendarDayDetailDto })
  day(@Query('date') date: string) {
    return this.eventsService.day(date);
  }

  @Get('my')
  @ApiQuery({ name: 'month', type: String, required: false })
  @ApiOkResponse({ type: CalendarEventsMonthDto })
  my(@CurrentSession() session: SessionUser, @Query('month') month?: string) {
    return this.eventsService.myMonth(session.employeeId, month);
  }

  @Get('filters')
  @ApiOkResponse({ type: CalendarFiltersDto })
  filters() {
    return this.filtersService.options();
  }

  @Get('ical')
  @Header('Content-Type', 'text/calendar; charset=utf-8')
  @ApiQuery({ name: 'type', type: String, required: false })
  @ApiOkResponse({ type: String })
  ical(@Query('type') type?: string) {
    return this.icalService.feed({ type: type as never });
  }
}
