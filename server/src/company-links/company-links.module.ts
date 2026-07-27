import { Module } from '@nestjs/common';
import { CompanyLinksController } from './company-links.controller';
import { CompanyLinksService } from './company-links.service';

@Module({
  controllers: [CompanyLinksController],
  providers: [CompanyLinksService],
})
export class CompanyLinksModule {}
