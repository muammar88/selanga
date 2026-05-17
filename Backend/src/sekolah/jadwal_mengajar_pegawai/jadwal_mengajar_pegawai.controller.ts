import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JWTPegawaiAuthGuard } from '../common/guards/jwt-pegawai-auth.guard';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JadwalMengajarPegawaiService } from './jadwal_mengajar_pegawai.service';

@Controller('sekolah/:uuid/pegawai/jadwal-mengajar')
@UseGuards(JWTPegawaiAuthGuard)
export class JadwalMengajarPegawaiController {
  constructor(private readonly service: JadwalMengajarPegawaiService) {}

  @Get()
  async getJadwal(
    @CurrentSekolah('id') pegawaiId: number,
    @CurrentSekolah('sekolah_id') sekolahId: number,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const data = await this.service.getJadwal(
      pegawaiId,
      sekolahId,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
    return {
      message: 'Success',
      data,
    };
  }
}
