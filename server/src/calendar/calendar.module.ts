import { Module } from '@nestjs/common';
import { MeModule } from '../me/me.module';
import { CalendarEventsService } from './calendar-events.service';
import { CalendarFiltersService } from './calendar-filters.service';
import { CalendarIcalService } from './calendar-ical.service';
import { CalendarController } from './calendar.controller';
import { CalendarService } from './calendar.service';

@Module({
  imports: [MeModule],
  controllers: [CalendarController],
  providers: [
    CalendarService,
    CalendarEventsService,
    CalendarFiltersService,
    CalendarIcalService,
  ],
})
export class CalendarModule {}
