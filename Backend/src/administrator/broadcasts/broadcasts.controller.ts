import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import { BroadcastsService } from './broadcasts.service';
import {
  CreateBroadcastDto,
  FindBroadcastsDto,
  FindBroadcastSchoolOptionsDto,
  FindRecipientsDto,
} from './dto/broadcast.dto';

type AdminRequest = Request & {
  user: { id: number; username: string; fullname: string };
};

@Controller('administrator/broadcasts')
@UseGuards(JwtAdminAuthGuard)
export class BroadcastsController {
  constructor(private readonly broadcasts: BroadcastsService) {}

  @Get()
  findAll(@Query() query: FindBroadcastsDto) {
    return this.broadcasts.findAll(query);
  }

  @Get('school-options')
  schoolOptions(@Query() query: FindBroadcastSchoolOptionsDto) {
    return this.broadcasts.schoolOptions(query);
  }

  @Post()
  create(@Body() dto: CreateBroadcastDto, @Req() req: AdminRequest) {
    return this.broadcasts.createManual(dto, req.user);
  }

  @Get(':id/recipients')
  recipients(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: FindRecipientsDto,
  ) {
    return this.broadcasts.recipients(id, query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.broadcasts.findOne(id);
  }
}
