import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { LogActivity } from '../common/decorators/log-activity.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreatePaymentSppDto } from './dto/create.dto';
import { PembayaranSppService } from './pembayaran-spp.service';
import { ValidatePaymentSppPipe } from './pipes/validate-payment-spp.pipe';

@Controller('sekolah/:sekolah_uuid/pembayaran-spp')
@UseGuards(JwtSekolahAuthGuard)
export class PembayaranSppController {
  constructor(private readonly pembayaranSppService: PembayaranSppService) {}

  @Get('siswa')
  async findSiswaByNis(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('nis') nis?: string,
  ) {
    return await this.pembayaranSppService.findSiswaByNis(
      sekolah_id,
      nis ?? '',
    );
  }

  @Get('tagihan-siswa/:siswa_id')
  async getTagihanSiswa(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('siswa_id', ParseIntPipe) siswa_id: number,
  ) {
    return await this.pembayaranSppService.getTagihanSiswa(
      sekolah_id,
      siswa_id,
    );
  }

  @Get('hari-ini')
  async findTodayTransactions(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
  ) {
    return await this.pembayaranSppService.findTodayTransactions(
      sekolah_id,
      search,
    );
  }

  @Get('detail/:id')
  async getDetailTransaction(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return await this.pembayaranSppService.findOneTransaction(sekolah_id, id);
  }

  @Post('payment')
  @UsePipes(ValidatePaymentSppPipe)
  @LogActivity({
    description: (req, res) => {
      const invoice = res?.data?.invoice_number ?? '-';
      const amount = res?.data?.amount_paid
        ? `Rp ${Number(res.data.amount_paid).toLocaleString('id-ID')}`
        : '-';
      const payer = req.body?.payer_name ?? 'tidak diketahui';
      return `Pembayaran SPP invoice "${invoice}" sebesar ${amount} diterima dari "${payer}"`;
    },
    module: 'pembayaran_spp',
    action: 'payment',
  })
  async payment(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @CurrentSekolah('uuid') sekolah_uuid: string,
    @Req() req: any,
    @Body() createPaymentSpp: CreatePaymentSppDto,
  ) {
    const pegawai_id = req.user.pegawai_id;
    return await this.pembayaranSppService.payment(
      sekolah_id,
      pegawai_id,
      createPaymentSpp,
      sekolah_uuid,
    );
  }
}
