import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JWTPegawaiAuthGuard } from '../common/guards/jwt-pegawai-auth.guard';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { PresensiPegawaiService } from './presensi_pegawai.service';
import { CreatePresensiDto } from '../presensi/dto/create-presensi.dto';

@Controller('sekolah/:uuid/pegawai')
@UseGuards(JWTPegawaiAuthGuard)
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

  @Post('presensi')
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createPresensiDto: CreatePresensiDto,
  ): Promise<{ data: any }> {
    const result = await this.service.create(
      Number(sekolah_id),
      createPresensiDto,
    );
    return { data: result };
  }
}
