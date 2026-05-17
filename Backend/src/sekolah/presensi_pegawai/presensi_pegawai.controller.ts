import { Controller, Get, UseGuards } from '@nestjs/common';
import { JWTPegawaiAuthGuard } from '../common/guards/jwt-pegawai-auth.guard';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { PresensiPegawaiService } from './presensi_pegawai.service';

@Controller('sekolah/:uuid/pegawai/presensi')
@UseGuards(JWTPegawaiAuthGuard)
export class PresensiPegawaiController {
  constructor(private readonly service: PresensiPegawaiService) {}

  @Get()
  async getPresensi(
    @CurrentSekolah('id') pegawaiId: number,
    @CurrentSekolah('sekolah_id') sekolahId: number,
  ) {
    const data = await this.service.getPresensiHistory(pegawaiId, sekolahId);
    return {
      message: 'Success',
      data,
    };
  }
}
