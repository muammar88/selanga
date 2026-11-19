import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JWTPegawaiAuthGuard } from '../common/guards/jwt-pegawai-auth.guard';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { PresensiPegawaiService } from './presensi_pegawai.service';
import { CreatePresensiPegawaiDto } from '../presensi/dto/create-presensi-pegawai.dto';
import { SekolahTenantGuard } from '../common/guards/jwt-auth.guard';

@Controller('sekolah/:uuid/pegawai')
@UseGuards(JWTPegawaiAuthGuard, SekolahTenantGuard)
export class PresensiPegawaiController {
  constructor(private readonly service: PresensiPegawaiService) {}

  @Get('list_presensi')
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

  @Get('waktu-sekolah')
  async getSchoolClock(@CurrentSekolah('sekolah_id') sekolahId: number) {
    return {
      data: await this.service.getSchoolClock(Number(sekolahId)),
    };
  }

  @Post('presensi')
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @CurrentSekolah('id') pegawaiId: number,
    @Body() createPresensiDto: CreatePresensiPegawaiDto,
  ): Promise<{ data: any }> {
    const { pegawai_id: _ignoredPegawaiId, ...presensiData } =
      createPresensiDto;
    const result = await this.service.create(
      Number(sekolah_id),
      Number(pegawaiId),
      presensiData,
    );
    return { data: result };
  }
}
