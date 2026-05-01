import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { RingkasanPembayaranSppService } from './ringkasan-pembayaran-spp.service';

@Controller('sekolah/:sekolah_uuid/ringkasan-pembayaran-spp')
@UseGuards(JwtSekolahAuthGuard) 
export class RingkasanPembayaranSppController {
  constructor(private readonly ringkasanService: RingkasanPembayaranSppService) {}

  @Get('stats')
  async getStats(@CurrentSekolah('sekolah_id') sekolah_id: number) {
    return await this.ringkasanService.getStats(sekolah_id);
  }

  @Get('siswa')
  async getStudentRecap(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return await this.ringkasanService.getStudentRecap(
      sekolah_id,
      search,
      cursor ? parseInt(cursor, 10) : undefined,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Get('laporan-pendapatan')
  async getIncomeReport(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('start_date') start_date?: string,
    @Query('end_date') end_date?: string,
  ) {
    return await this.ringkasanService.getIncomeReport(
      sekolah_id,
      start_date,
      end_date,
    );
  }
}
