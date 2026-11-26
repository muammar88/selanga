import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { SekolahTenantGuard } from '../common/guards/jwt-auth.guard';
import { JWTPegawaiAuthGuard } from '../common/guards/jwt-pegawai-auth.guard';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JadwalMengajarPegawaiService } from './jadwal_mengajar_pegawai.service';

@Controller('pegawai/:uuid/jadwal-mengajar')
@UseGuards(JWTPegawaiAuthGuard, SekolahTenantGuard)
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
