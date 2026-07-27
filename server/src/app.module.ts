import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CompanyLinksModule } from './company-links/company-links.module';
import { EmployeesModule } from './employees/employees.module';
import { ItemsModule } from './items/items.module';
import { MeModule } from './me/me.module';
import { PeopleModule } from './people/people.module';
import { PostsModule } from './posts/posts.module';
import { PrismaModule } from './shared/database/prisma.module';
import { TimeOffModule } from './time-off/time-off.module';

@Module({
  imports: [
    PrismaModule,
    ItemsModule,
    MeModule,
    EmployeesModule,
    PeopleModule,
    TimeOffModule,
    PostsModule,
    CompanyLinksModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
