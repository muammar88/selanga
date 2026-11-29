import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  CreateUserGroupDto,
  FindUserGroupsDto,
  UpdateUserGroupDto,
} from './dto/user-group.dto';
import { UserGroupsService } from './user-groups.service';

type AdminRequest = Request & {
  user: { id: number; username: string; fullname: string };
};

@Controller('administrator/user-groups')
@UseGuards(JwtAdminAuthGuard)
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class UserGroupsController {
  constructor(private readonly groups: UserGroupsService) {}

  @Get()
  findAll(@Query() query: FindUserGroupsDto) {
    return this.groups.findAll(query);
  }

  @Get('access-options')
  accessOptions() {
    return this.groups.accessOptions();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.groups.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateUserGroupDto, @Req() req: AdminRequest) {
    return this.groups.create(dto, req.user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserGroupDto,
    @Req() req: AdminRequest,
  ) {
    return this.groups.update(id, dto, req.user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: AdminRequest) {
    return this.groups.remove(id, req.user);
  }
}
