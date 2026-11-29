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
import { AdminTabAccess } from '../common/admin-access.decorator';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import { BrokerFeesService } from './broker-fees.service';
import {
  CreateBrokerFeePaymentDto,
  FindBrokerFeeAccrualsDto,
  FindBrokerFeePaymentsDto,
  VoidBrokerFeePaymentDto,
} from './dto/broker.dto';

type AdminRequest = Request & {
  user: { id: number; username: string; fullname: string };
};

@Controller('administrator')
@UseGuards(JwtAdminAuthGuard)
export class BrokerFeesController {
  constructor(private readonly fees: BrokerFeesService) {}

  @Get('broker-fees')
  @AdminTabAccess('riwayat_pembayaran_fee_broker')
  accruals(@Query() query: FindBrokerFeeAccrualsDto) {
    return this.fees.findAllAccruals(query);
  }

  @Get('broker-fee-payments')
  @AdminTabAccess('riwayat_pembayaran_fee_broker')
  payments(@Query() query: FindBrokerFeePaymentsDto) {
    return this.fees.findAllPayments(query);
  }

  @Post('broker-fee-payments')
  @AdminTabAccess('riwayat_pembayaran_fee_broker')
  createPayment(
    @Body() dto: CreateBrokerFeePaymentDto,
    @Req() req: AdminRequest,
  ) {
    return this.fees.createPayment(dto, req.user);
  }

  @Get('broker-fee-payments/:id')
  @AdminTabAccess('riwayat_pembayaran_fee_broker')
  payment(@Param('id', ParseUUIDPipe) id: string) {
    return this.fees.findOnePayment(id);
  }

  @Post('broker-fee-payments/:id/void')
  @AdminTabAccess('riwayat_pembayaran_fee_broker')
  voidPayment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VoidBrokerFeePaymentDto,
    @Req() req: AdminRequest,
  ) {
    return this.fees.voidPayment(id, dto, req.user);
  }
}
