import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CompanyLinksService } from './company-links.service';
import { CompanyLinkDto } from './dto/company-link.dto';

@ApiTags('company-links')
@Controller('company-links')
export class CompanyLinksController {
  constructor(private readonly companyLinksService: CompanyLinksService) {}

  @Get()
  @ApiOkResponse({ type: CompanyLinkDto, isArray: true })
  findAll() {
    return this.companyLinksService.findAll();
  }
}
