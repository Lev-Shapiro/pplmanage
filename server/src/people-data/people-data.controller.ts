import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseEnumPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiParam, ApiTags } from '@nestjs/swagger';
import { RequireAdmin } from '../auth/require-admin.decorator';
import { PeopleFieldTab } from '../generated/prisma/client';
import {
  CreatePeopleFieldDto,
  UpdatePeopleFieldDto,
} from './dto/mutate-field.dto';
import {
  CreatePeopleFieldGroupDto,
  UpdatePeopleFieldGroupDto,
} from './dto/mutate-group.dto';
import {
  PeopleDataTabDto,
  PeopleFieldDto,
  PeopleFieldGroupDto,
  SummaryChipDto,
} from './dto/people-data-tab.dto';
import { UpdateSummaryDto } from './dto/update-summary.dto';
import { PeopleDataService } from './people-data.service';

@ApiTags('people-data')
@Controller('people-data')
@RequireAdmin()
export class PeopleDataController {
  constructor(private readonly peopleDataService: PeopleDataService) {}

  @Get('tabs/:tab')
  @ApiParam({ name: 'tab', enum: PeopleFieldTab })
  @ApiOkResponse({ type: PeopleDataTabDto })
  findTab(
    @Param('tab', new ParseEnumPipe(PeopleFieldTab)) tab: PeopleFieldTab,
  ) {
    return this.peopleDataService.findTab(tab);
  }

  @Post('groups')
  @ApiBody({ type: CreatePeopleFieldGroupDto })
  @ApiOkResponse({ type: PeopleFieldGroupDto })
  createGroup(@Body() dto: CreatePeopleFieldGroupDto) {
    return this.peopleDataService.createGroup(dto);
  }

  @Patch('groups/:id')
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UpdatePeopleFieldGroupDto })
  @ApiOkResponse({ type: PeopleFieldGroupDto })
  updateGroup(@Param('id') id: string, @Body() dto: UpdatePeopleFieldGroupDto) {
    return this.peopleDataService.updateGroup(id, dto);
  }

  @Delete('groups/:id')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse()
  deleteGroup(@Param('id') id: string) {
    return this.peopleDataService.deleteGroup(id);
  }

  @Post('fields')
  @ApiBody({ type: CreatePeopleFieldDto })
  @ApiOkResponse({ type: PeopleFieldDto })
  createField(@Body() dto: CreatePeopleFieldDto) {
    return this.peopleDataService.createField(dto);
  }

  @Patch('fields/:id')
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UpdatePeopleFieldDto })
  @ApiOkResponse({ type: PeopleFieldDto })
  updateField(@Param('id') id: string, @Body() dto: UpdatePeopleFieldDto) {
    return this.peopleDataService.updateField(id, dto);
  }

  @Delete('fields/:id')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse()
  deleteField(@Param('id') id: string) {
    return this.peopleDataService.deleteField(id);
  }

  @Put('summary')
  @ApiBody({ type: UpdateSummaryDto })
  @ApiOkResponse({ type: SummaryChipDto, isArray: true })
  updateSummary(@Body() dto: UpdateSummaryDto) {
    return this.peopleDataService.updateSummary(dto.fieldIds);
  }
}
