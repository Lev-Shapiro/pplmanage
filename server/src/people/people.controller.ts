import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  SORT_DIRECTIONS,
  SORT_FIELDS,
  DirectoryQueryDto,
} from './dto/directory-query.dto';
import { DirectoryResultDto } from './dto/directory-result.dto';
import { FilterOptionsDto } from './dto/filter-options.dto';
import { PeopleService } from './people.service';

@ApiTags('people')
@Controller('people')
export class PeopleController {
  constructor(private readonly peopleService: PeopleService) {}

  @Get('directory')
  @ApiQuery({ name: 'page', type: Number, required: false })
  @ApiQuery({ name: 'search', type: String, required: false })
  @ApiQuery({ name: 'sort', enum: SORT_FIELDS, required: false })
  @ApiQuery({ name: 'direction', enum: SORT_DIRECTIONS, required: false })
  @ApiQuery({
    name: 'position',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({
    name: 'department',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({
    name: 'division',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({
    name: 'location',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({
    name: 'workType',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({
    name: 'jobLevel',
    type: String,
    isArray: true,
    required: false,
  })
  @ApiQuery({ name: 'status', type: String, isArray: true, required: false })
  @ApiQuery({ name: 'manager', type: String, isArray: true, required: false })
  @ApiQuery({ name: 'team', type: String, isArray: true, required: false })
  @ApiOkResponse({ type: DirectoryResultDto })
  directory(@Query() query: DirectoryQueryDto) {
    return this.peopleService.directory(query);
  }

  @Get('filter-options')
  @ApiOkResponse({ type: FilterOptionsDto })
  filterOptions() {
    return this.peopleService.filterOptions();
  }
}
