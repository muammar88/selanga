import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { BelumBayarSppService } from './belum-bayar-spp.service';
import { CreatePaymentSppDto } from './dto/create.dto';
import { ValidatePaymentSppPipe } from './pipes/validate-payment-spp.pipe';

@Controller('sekolah/:sekolah_uuid/belum-bayar-spp')
@UseGuards(JwtSekolahAuthGuard)
export class BelumBayarSppController {
  constructor(private readonly sppService: BelumBayarSppService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
    @Query('siswa_id') siswa_id?: string,
  ) {
    return await this.sppService.findAll(
      sekolah_id,
      search,
      cursor ? parseInt(cursor, 10) : undefined,
      limit ? parseInt(limit, 10) : 10,
      siswa_id ? parseInt(siswa_id, 10) : undefined,
    );
  }

  @Post('payment')
  async payment(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Req() req: any,
    @Body(ValidatePaymentSppPipe) createPaymentSpp: CreatePaymentSppDto,
  ) {
    const pegawai_id = req.user?.id || req.user?.pegawai_id || 1; // Fallback untuk testing jika req.user belum ada
    return await this.sppService.payment(
      sekolah_id,
      pegawai_id,
      createPaymentSpp,
    );
  }
}
