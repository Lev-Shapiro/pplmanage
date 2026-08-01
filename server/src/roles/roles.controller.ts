import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiParam, ApiTags } from '@nestjs/swagger';
import { RequireAdmin } from '../auth/require-admin.decorator';
import { CreateRoleDto } from './dto/create-role.dto';
import { PermissionCatalogDto } from './dto/permission-catalog.dto';
import { RoleDetailDto } from './dto/role-detail.dto';
import { RoleListItemDto } from './dto/role-list-item.dto';
import { SavePermissionsDto } from './dto/save-permissions.dto';
import { RolesService } from './roles.service';

@ApiTags('roles')
@Controller('roles')
@RequireAdmin()
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @ApiOkResponse({ type: RoleListItemDto, isArray: true })
  findAll() {
    return this.rolesService.findAll();
  }

  @Get('permission-catalog')
  @ApiOkResponse({ type: PermissionCatalogDto })
  getCatalog() {
    return this.rolesService.getCatalog();
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse({ type: RoleDetailDto })
  findOne(@Param('id') id: string) {
    return this.rolesService.findOne(id);
  }

  @Post()
  @ApiBody({ type: CreateRoleDto })
  @ApiOkResponse({ type: RoleListItemDto })
  create(@Body() dto: CreateRoleDto) {
    return this.rolesService.create(dto);
  }

  @Put(':id/permissions')
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: SavePermissionsDto })
  @ApiOkResponse()
  savePermissions(@Param('id') id: string, @Body() dto: SavePermissionsDto) {
    return this.rolesService.savePermissions(id, dto);
  }

  @Delete(':id')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse()
  remove(@Param('id') id: string) {
    return this.rolesService.remove(id);
  }
}
