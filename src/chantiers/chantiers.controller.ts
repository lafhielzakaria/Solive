import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../schemas/User/userRole.js';
import { ChantiersService, CurrentUser, ChantierFilters } from './chantiers.service.js';
import { CreateChantierDto } from './dto/create-chantier.dto.js';
import { UpdateChantierDto } from './dto/update-chantier.dto.js';

type AuthenticatedRequest = Request & { user: CurrentUser };

@Controller('api/chantiers')
export class ChantiersController {
  constructor(private readonly chantiersService: ChantiersService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.CONDUCTOR)
  create(@Body() dto: CreateChantierDto) {
    return this.chantiersService.create(dto);
  }

  @Get()
  findAll(@Query() filters: ChantierFilters, @Req() request: AuthenticatedRequest) {
    return this.chantiersService.findAll(filters, request.user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.chantiersService.findOne(id, request.user);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.CONDUCTOR)
  update(@Param('id') id: string, @Body() dto: UpdateChantierDto) {
    return this.chantiersService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.CONDUCTOR)
  remove(@Param('id') id: string) {
    return this.chantiersService.remove(id);
  }
}
