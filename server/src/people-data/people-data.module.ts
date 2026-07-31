import { Module } from '@nestjs/common';
import { PeopleDataController } from './people-data.controller';
import { PeopleDataService } from './people-data.service';

@Module({
  controllers: [PeopleDataController],
  providers: [PeopleDataService],
})
export class PeopleDataModule {}
