import { Controller, Get, UseGuards } from '@nestjs/common';
import { JWTPegawaiAuthGuard } from '../common/guards/jwt-pegawai-auth.guard';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { DashboardPegawaiService } from './dashboard_pegawai.service';

@Controller('sekolah/:uuid/pegawai/dashboard')
@UseGuards(JWTPegawaiAuthGuard)
export class DashboardPegawaiController {
  constructor(private readonly service: DashboardPegawaiService) {}

  @Get()
  async getDashboardData(
    @CurrentSekolah('id') pegawaiId: number,
    @CurrentSekolah('sekolah_id') sekolahId: number,
  ) {
    const data = await this.service.getDashboardStatsAndActivities(pegawaiId, sekolahId);
    return {
      message: 'Success',
      data,
    };
  }
}
