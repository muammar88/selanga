import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { AdminTabAccess } from '../common/admin-access.decorator';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import { BrokersService } from './brokers.service';
import {
  CreateBrokerDto,
  FindBrokersDto,
  UpdateBrokerDto,
} from './dto/broker.dto';

type AdminRequest = Request & {
  user: { id: number; username: string; fullname: string };
};

@Controller('administrator/brokers')
@UseGuards(JwtAdminAuthGuard)
@AdminTabAccess('daftar_broker')
export class BrokersController {
  constructor(private readonly brokers: BrokersService) {}

  @Get()
  findAll(@Query() query: FindBrokersDto) {
    return this.brokers.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.brokers.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateBrokerDto, @Req() req: AdminRequest) {
    return this.brokers.create(dto, req.user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBrokerDto,
    @Req() req: AdminRequest,
  ) {
    return this.brokers.update(id, dto, req.user);
  }

  @Post(':id/archive')
  archive(@Param('id', ParseIntPipe) id: number, @Req() req: AdminRequest) {
    return this.brokers.archive(id, req.user);
  }
}

@Controller('administrator/broker-options')
@UseGuards(JwtAdminAuthGuard)
@AdminTabAccess(
  'daftar_broker',
  'daftar_sekolah',
  'riwayat_pembayaran_langganan',
  'riwayat_pembayaran_fee_broker',
)
export class BrokerOptionsController {
  constructor(private readonly brokers: BrokersService) {}

  @Get()
  options(
    @Query('search') search?: string,
    @Query('includeArchivedWithDebt') includeArchivedWithDebt?: string,
  ) {
    return this.brokers.options(
      search,
      includeArchivedWithDebt === 'true',
    );
  }
}
