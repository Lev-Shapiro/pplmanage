import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { CalendarModule } from './calendar/calendar.module';
import { CompanyLinksModule } from './company-links/company-links.module';
import { EmployeesModule } from './employees/employees.module';
import { ItemsModule } from './items/items.module';
import { MeModule } from './me/me.module';
import { PeopleModule } from './people/people.module';
import { PeopleDataModule } from './people-data/people-data.module';
import { PostsModule } from './posts/posts.module';
import { PrismaModule } from './shared/database/prisma.module';
import { RolesModule } from './roles/roles.module';
import { TasksModule } from './tasks/tasks.module';
import { TimeOffModule } from './time-off/time-off.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    ItemsModule,
    MeModule,
    EmployeesModule,
    PeopleModule,
    PeopleDataModule,
    RolesModule,
    TimeOffModule,
    TasksModule,
    PostsModule,
    CompanyLinksModule,
    CalendarModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
